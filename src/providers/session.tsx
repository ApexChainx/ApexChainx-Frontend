"use client";
/** ApexChain Network Operations Intelligence Platform */

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    api,
    clearTokens,
    getAccessToken,
    setTokens,
} from "@/lib/api";
import { ENDPOINTS } from "@/lib/endpoints";
import { logger } from "@/lib/logger";
import { checkLogoutRateLimit } from "@/lib/logout-rate-limit";
import { saveRedirect } from "@/lib/auth/redirectStorage";
import { markSessionExpired } from "@/lib/auth/session-expiry";
import { resetPreferences } from "@/lib/preferences";
import { clearSessionSnapshot } from "@/lib/session-snapshot";
import {
    evaluateIdleStatus,
    SESSION_ACTIVITY_EVENTS,
    SESSION_IDLE_CHECK_INTERVAL_MS,
    SESSION_IDLE_TIMEOUT_MS,
} from "@/lib/session-timeout";

/**
 * localStorage flag recording that this browser has successfully
 * authenticated at least once. Unlike `wasAuthenticatedRef` it survives hard
 * refreshes, so a first-visit bootstrap failure is never mistaken for a real
 * logout (and never triggers a premature logout broadcast to other tabs).
 */
const SESSION_FLAG_KEY = "noc_session_seen";

/** Bootstrap retry policy for transient (non-auth) failures. */
const MAX_BOOTSTRAP_ATTEMPTS = 3;
const BOOTSTRAP_RETRY_BASE_MS = 1_000;
const BOOTSTRAP_RETRY_CAP_MS = 5_000;

/**
 * Issue #526 — per-attempt timeout budget. A stalled request (firewall
 * blackhole, hung proxy) previously never settled, leaving the app on the
 * loading shell indefinitely. Each attempt now aborts after this budget.
 */
const BOOTSTRAP_ATTEMPT_TIMEOUT_MS = 10_000;

/** Error name surfaced by AbortSignal.timeout() when the budget is exceeded. */
const TIMEOUT_ERROR_NAME = "TimeoutError";

import {
    createSessionSync,
    type SessionSync,
    type SessionSyncMessage,
} from "@/lib/session-sync";

import {
    connectSessionSse,
    type SseConnection,
} from "@/lib/session-sse";

import {
    startHeartbeat,
    type HeartbeatHandle,
} from "@/lib/session-heartbeat";

export type SessionState =
  | "loading"
  | "authenticated"
  | "unauthenticated";

/**
 * Result of a logout attempt. `serverRevoked` distinguishes a confirmed
 * server-side session revocation from a case where local state was cleared
 * but the server logout request never succeeded (rate-limited, network
 * failure, or a non-2xx response) — in that case the httpOnly session
 * cookie may still be valid server-side, and callers should warn the user
 * rather than silently treating this the same as a clean logout.
 */
export interface LogoutResult {
  serverRevoked: boolean;
}

import type { SessionUser } from "@/types/session";

export type { SessionUser };

interface SessionContextValue {
  state: SessionState;
  user: SessionUser | null;
  isAuthenticated: boolean;

  logout: () => Promise<LogoutResult>;

  storeSession: (
    accessToken: string,
    refreshToken: string,
    user: SessionUser
  ) => void;

  refreshSession: () => Promise<void>;
}

const SessionContext =
  createContext<SessionContextValue | null>(null);

function isBrowser() {
  return typeof window !== "undefined";
}

function getSessionFlagKey(userId: string): string {
  return `${SESSION_FLAG_KEY}:${encodeURIComponent(userId)}`;
}

function hasSessionFlag(): boolean {
  if (!isBrowser()) return false;
  try {
    if (window.localStorage.getItem(SESSION_FLAG_KEY) === "1") return true;
    return Object.keys(window.localStorage).some((key) =>
      key.startsWith(`${SESSION_FLAG_KEY}:`),
    );
  } catch {
    return false;
  }
}

function setSessionFlag(userId: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(getSessionFlagKey(userId), "1");
  } catch {
    // Storage may be unavailable (e.g. private browsing) — non-fatal.
  }
}

function clearSessionFlag(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(SESSION_FLAG_KEY);
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(`${SESSION_FLAG_KEY}:`)) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    // Storage may be unavailable (e.g. private browsing) — non-fatal.
  }
}

export function SessionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [state, setState] =
    useState<SessionState>("loading");

  const [user, setUser] =
    useState<SessionUser | null>(null);

  // Issue #526 — bootstrap feedback and terminal retry state.
  const [bootstrapNotice, setBootstrapNotice] = useState<string | null>(null);
  const [bootstrapTerminal, setBootstrapTerminal] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  // Issue #1172 — idle-session warning + expiry marker.
  const [idleWarning, setIdleWarning] = useState(false);
  const [idleRemainingMs, setIdleRemainingMs] = useState(SESSION_IDLE_TIMEOUT_MS);
  const lastActivityRef = useRef(0);
  const idleWarningRef = useRef(false);
  const staySignedInRef = useRef<HTMLButtonElement | null>(null);
  const clearingSessionRef = useRef(false);

  const syncRef =
    useRef<SessionSync | null>(null);

  const sseRef =
    useRef<SseConnection | null>(null);

  const heartbeatRef =
    useRef<HeartbeatHandle | null>(null);

  const mountedRef = useRef(true);

  /**
   * Mirrors the authenticated user so event handlers (cross-tab broadcasts)
   * can compare against the current identity without a re-render.
   */
  const userRef = useRef<SessionUser | null>(null);

  /**
   * wasAuthenticatedRef tracks whether the user was previously authenticated
   * on this tab, so we only broadcast "logout" when we had an active session
   * (e.g. not during the initial bootstrap when no session exists).
   */
  const wasAuthenticatedRef = useRef(false);

  /**
   * -------------------------
   * Helpers
   * -------------------------
   */

  const setAuthenticated = useCallback(
    (sessionUser: SessionUser | null) => {
      wasAuthenticatedRef.current = true;
      lastActivityRef.current = Date.now();
      idleWarningRef.current = false;
      setIdleWarning(false);
      setIdleRemainingMs(SESSION_IDLE_TIMEOUT_MS);
      if (sessionUser) {
        setSessionFlag(sessionUser.id);
        userRef.current = sessionUser;
      } else {
        userRef.current = null;
      }
      setUser(sessionUser);
      setState("authenticated");
    },
    []
  );

  /**
   * Broadcast helpers — send messages to other tabs via SharedWorker/BroadcastChannel
   */

  function broadcastLogout() {
    // Only broadcast if this tab — or this browser, across hard refreshes —
    // was previously authenticated. Otherwise the initial bootstrap failure
    // on a first visit would incorrectly tell other tabs to clear their
    // still-valid sessions.
    if (!wasAuthenticatedRef.current && !hasSessionFlag()) return;
    syncRef.current?.postMessage({ type: "logout" });
  }

  function broadcastAuth(sessionUser: SessionUser) {
    syncRef.current?.postMessage({
      type: "authenticated",
      user: sessionUser,
    });
  }

  const clearSession = useCallback(async () => {
    // clearTokens() dispatches `auth:logout`, whose listener calls back into
    // clearSession. Guard against this re-entrant cascade (and duplicate
    // cache wipes) while still allowing the outer call to finish.
    if (clearingSessionRef.current) return;
    clearingSessionRef.current = true;

    try {
      clearTokens();
      setUser(null);
      setState("unauthenticated");
      // Issue #526 — a definitive logout is not a slow-connection state.
      setBootstrapNotice(null);
      setBootstrapTerminal(false);
      idleWarningRef.current = false;
      setIdleWarning(false);
      broadcastLogout();
      clearSessionFlag();

      // Issue #413 — resetPreferences previously had zero callers, so a
      // signed-out user's in-memory preferences, the
      // `apexchain_user_preferences` localStorage entry, and the hydration
      // flag all survived logout. On a shared/kiosk browser the next operator
      // to sign in would inherit the previous user's table density, column
      // visibility, and filter presets — a cross-user information leak.
      // clearSession is the single choke point for every logout path (user-
      // initiated logout, a definitive 401/403 during bootstrap or refresh,
      // the `auth:logout` window event, and cross-tab/session-revoked
      // broadcasts), so resetting preferences here covers all of them
      // uniformly. resetPreferences() clears the whole store; the codebase
      // does not currently declare any preference as device-level (the
      // "theme" setting on the settings page is stored under its own
      // `theme` localStorage key, entirely outside UserPreferences/
      // apexchain_user_preferences, so it is already excluded and is
      // untouched by this reset).
      resetPreferences();

      // Issue #559 — Clear all cache surfaces (IndexedDB, React Query, mutation queue, SW)
      await clearSessionSnapshot();
    } finally {
      clearingSessionRef.current = false;
    }
  }, []);

  const staySignedIn = useCallback(() => {
    lastActivityRef.current = Date.now();
    idleWarningRef.current = false;
    setIdleWarning(false);
    setIdleRemainingMs(SESSION_IDLE_TIMEOUT_MS);
  }, []);

  /**
   * -------------------------
   * Cross-tab sync (SharedWorker / BroadcastChannel)
   * -------------------------
   */

  useEffect(() => {
    const sync = createSessionSync();
    if (!sync) return;

    syncRef.current = sync;

    sync.setHandler((msg: SessionSyncMessage) => {
      switch (msg.type) {
        case "logout":
          clearSession();
          break;

        case "authenticated":
          // Ignore a redundant announcement of the same user so another
          // tab's echo doesn't churn the heartbeat/SSE lifecycle.
          if (msg.user.id === userRef.current?.id) break;
          setAuthenticated(msg.user);
          break;

        default:
          break;
      }
    });

    return () => {
      sync.close();
      syncRef.current = null;
    };
  }, [clearSession, setAuthenticated]);

  /**
   * Issue #524 — fallback session beacon. When the SharedWorker path is
   * unavailable (browsers that do not support worker threads), cross-tab
   * sync degrades to BroadcastChannel announcements that only reach tabs
   * open when they were posted. Re-announce the authenticated user on an
   * interval so a freshly opened tab adopts the session and missed
   * announcements re-synchronise. Skipped while the document is hidden to
   * keep background tabs quiet.
   */
  useEffect(() => {
    if (!syncRef.current?.usesWorkerFallback) return;

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      const currentUser = userRef.current;
      if (currentUser) broadcastAuth(currentUser);
    }, 15_000);

    return () => window.clearInterval(interval);
  }, [broadcastAuth]);

  /**
   * -------------------------
   * SSE connection for cross-device session invalidation
   * -------------------------
   */

  useEffect(() => {
    // Only connect SSE when the user is authenticated
    if (state !== "authenticated") return;

    const sse = connectSessionSse((event) => {
      logger.info("session-revoked-via-sse", {
        reason: event.reason,
      });
      clearSession();
    }, {
      onReconnect: () => {
        void api.get(ENDPOINTS.auth.me).catch(() => undefined);
      },
    });

    sseRef.current = sse;

    return () => {
      sse.close();
      sseRef.current = null;
    };
  }, [state, clearSession]);

  /**
   * -------------------------
   * Heartbeat polling for session freshness
   * -------------------------
   */

  useEffect(() => {
    // Only poll when the user is authenticated
    if (state !== "authenticated") return;

    const heartbeat = startHeartbeat((_status) => {
      // The 401 interceptor in api.ts already calls clearTokens(),
      // which dispatches auth:logout — so this is a safety net.
      // If the heartbeat detects a revoked session the interceptor
      // handles cleanup automatically.
    });

    heartbeatRef.current = heartbeat;

    return () => {
      heartbeat.stop();
      heartbeatRef.current = null;
    };
  }, [state]);

  /**
   * -------------------------
   * Idle timeout / re-authentication warning (Issue #1172)
   * -------------------------
   */

  useEffect(() => {
    if (state !== "authenticated" || !isBrowser()) return;

    lastActivityRef.current = Date.now();
    let expired = false;

    const markActive = () => {
      lastActivityRef.current = Date.now();
      if (idleWarningRef.current) {
        idleWarningRef.current = false;
        setIdleWarning(false);
      }
    };

    const checkIdle = () => {
      if (expired || !mountedRef.current) return;

      const status = evaluateIdleStatus(lastActivityRef.current, Date.now());
      setIdleRemainingMs(status.remainingMs);

      if (status.expired) {
        expired = true;
        idleWarningRef.current = false;
        setIdleWarning(false);
        if (!window.location.pathname.startsWith("/login")) {
          try {
            saveRedirect(
              `${window.location.pathname}${window.location.search}${window.location.hash}`,
            );
          } catch {
            // Storage may be unavailable; still expire the session.
          }
        }
        markSessionExpired("idle_timeout");
        void clearSession();
        return;
      }

      if (status.shouldWarn !== idleWarningRef.current) {
        idleWarningRef.current = status.shouldWarn;
        setIdleWarning(status.shouldWarn);
      }
    };

    for (const eventName of SESSION_ACTIVITY_EVENTS) {
      window.addEventListener(eventName, markActive, { passive: true });
    }
    const interval = window.setInterval(checkIdle, SESSION_IDLE_CHECK_INTERVAL_MS);

    return () => {
      for (const eventName of SESSION_ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, markActive);
      }
      window.clearInterval(interval);
    };
  }, [state, clearSession]);

  // Move focus into the warning dialog so keyboard/screen-reader operators can
  // extend the session without hunting for the button behind the overlay.
  useEffect(() => {
    if (idleWarning) {
      staySignedInRef.current?.focus();
    }
  }, [idleWarning]);

  /**
   * -------------------------
   * Refresh Session
   * -------------------------
   */

  const refreshSession = useCallback(async () => {
    try {
      const response = await api.get<SessionUser>(
        ENDPOINTS.auth.me
      );

      if (!mountedRef.current) return;

      setAuthenticated(response.data);
      broadcastAuth(response.data);
    } catch (error) {
      const status = (error as { response?: { status?: number } })
        ?.response?.status;

      // Only a definitive 401/403 means the session was revoked. Network
      // errors, timeouts and 5xx responses must not destroy a session that
      // may still be valid on the server.
      if (status !== 401 && status !== 403) {
        logger.warn("session-refresh-unreachable", {
          message: error instanceof Error ? error.message : String(error),
        });
        return;
      }

      logger.error("session-refresh-failed", {
        status,
        message: error instanceof Error ? error.message : String(error),
      });

      if (!mountedRef.current) return;

      clearSession();
    }
  }, [clearSession, setAuthenticated]);

  /**
   * -------------------------
   * Bootstrap Session
   * -------------------------
   */

  useEffect(() => {
    mountedRef.current = true;

    if (!isBrowser()) return;

    const controller = new AbortController();
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;

    function getBootstrapRetryDelay(attempt: number): number {
      const exponentialDelay = Math.min(
        BOOTSTRAP_RETRY_BASE_MS * 2 ** attempt,
        BOOTSTRAP_RETRY_CAP_MS,
      );
      return exponentialDelay * (0.75 + Math.random() * 0.5);
    }

    function waitForRetry(attempt: number): Promise<void> {
      return new Promise((resolve) => {
        retryTimeout = setTimeout(() => {
          retryTimeout = null;
          resolve();
        }, getBootstrapRetryDelay(attempt));
      });
    }

    function isCanceled(error: unknown): boolean {
      return (error as { name?: string })?.name === "CanceledError";
    }

    function getStatus(error: unknown): number | undefined {
      return (error as { response?: { status?: number } })?.response?.status;
    }

    function isTimeout(error: unknown): boolean {
      return (error as { name?: string })?.name === TIMEOUT_ERROR_NAME;
    }

    /**
     * Issue #526 — every attempt gets an abortable timeout so a stalled
     * request (firewall blackhole, hung proxy) settles and the user can
     * retry instead of staring at an eternal loading shell.
     */
    function attemptSignal(): AbortSignal {
      return AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(BOOTSTRAP_ATTEMPT_TIMEOUT_MS),
      ]);
    }

    /** Non-blocking feedback while slow attempts retry (issue #526). */
    function noteSlowAttempt(attempt: number) {
      if (!mountedRef.current) return;
      setBootstrapNotice(
        attempt > 0
          ? "Connection seems slow — retrying…"
          : "Connection seems slow — waiting for the server…"
      );
    }

    function clearBootstrapFeedback() {
      if (!mountedRef.current) return;
      setBootstrapNotice(null);
      setBootstrapTerminal(false);
    }

    /**
     * Fallback validation via /auth/me. Distinguishes a definitive
     * "no session" (401/403 response) from a transient failure (network
     * error, timeout, 5xx) — only the former clears the session. Transient
     * failures are retried with backoff and never destroy cookies.
     */
    async function tryMe(attempt: number): Promise<void> {
      try {
        // With httpOnly cookies the cookie is sent automatically
        // (withCredentials). If a token is still readable, the interceptor
        // attaches it as a Bearer header.
        const response = await api.get<SessionUser>(
          ENDPOINTS.auth.me,
          {
            signal: attemptSignal(),
          } as Parameters<typeof api.get>[1]
        );

        if (!mountedRef.current) return;

        clearBootstrapFeedback();
        setAuthenticated(response.data);
      } catch (error: unknown) {
        if (isCanceled(error)) return;

        const status = getStatus(error);

        // A per-attempt timeout (or a pure network failure with no HTTP
        // status) is transient — tell the user the app is still trying,
        // never a forced logout.
        if (isTimeout(error) || status === undefined) {
          noteSlowAttempt(attempt);
        }

        // Definitive: the server says there is no valid session.
        if (status === 401 || status === 403) {
          logger.info("session-bootstrap-no-session", {
            source: "me",
            status,
          });

          if (!mountedRef.current) return;

          clearSession();
          return;
        }

        // Transient: the server could not be reached or errored. The
        // session may still be valid, so retry and never clear tokens.
        logger.warn("session-bootstrap-unreachable", {
          source: "me",
          attempt: attempt + 1,
          message: error instanceof Error ? error.message : String(error),
        });

        if (attempt < MAX_BOOTSTRAP_ATTEMPTS - 1) {
          await waitForRetry(attempt);
          if (!mountedRef.current) return;
          return tryMe(attempt + 1);
        }

        if (!mountedRef.current) return;

        // Give up on the UI state, but preserve cookies so a later refresh
        // or page load can recover the session without a forced logout.
        // Issue #526 — reach a terminal, actionable state instead of an
        // eternal spinner by surfacing a Retry affordance.
        setUser(null);
        setState("unauthenticated");
        setBootstrapNotice(null);
        setBootstrapTerminal(true);
      }
    }

    async function bootstrapSession() {
      const hasReadableToken = !!getAccessToken();
      const sessionSeen = hasSessionFlag();

      // A missing local flag is not proof that no cookie session exists:
      // privacy tools and clear-site-data can remove it while httpOnly
      // cookies remain valid. Probe the cookie-only endpoint on this path.
      void hasReadableToken;
      void sessionSeen;

      // 1) Prefer the dedicated cookie-session endpoint. It validates the
      //    httpOnly session cookies directly — without an Authorization
      //    header — so a hard refresh (where in-memory tokens are gone and a
      //    stale cookie token could mask a valid session) still restores the
      //    session. When the endpoint is not deployed yet (404/405) or is
      //    unreachable, fall back to /auth/me below.
      try {
        const sessionResponse = await api.get<SessionUser>(
          ENDPOINTS.auth.session,
          {
            signal: attemptSignal(),
            skipAuth: true,
          } as Parameters<typeof api.get>[1]
        );

        if (!mountedRef.current) return;

        clearBootstrapFeedback();
        setAuthenticated(sessionResponse.data);
        return;
      } catch (error: unknown) {
        if (isCanceled(error)) return;

        if (isTimeout(error)) {
          noteSlowAttempt(0);
        }

        const status = getStatus(error);

        if (status === 401 || status === 403) {
          logger.info("session-bootstrap-no-session", {
            source: "session",
            status,
          });

          if (!mountedRef.current) return;

          clearSession();
          return;
        }

        logger.debug("session-bootstrap-fallback", {
          source: "session",
          status,
        });
      }

      // 2) Fallback: validate via /auth/me with transient-error retries.
      await tryMe(0);
    }

    bootstrapSession();

    function handleLogoutEvent() {
      clearSession();
    }

    window.addEventListener(
      "auth:logout",
      handleLogoutEvent
    );

    return () => {
      mountedRef.current = false;

      controller.abort();
      if (retryTimeout) clearTimeout(retryTimeout);

      window.removeEventListener(
        "auth:logout",
        handleLogoutEvent
      );
    };
    // Issue #526 — bumping retryToken re-runs the bootstrap from its initial
    // state after the user retries from the terminal error screen.
  }, [clearSession, setAuthenticated, retryToken]);

  /**
   * -------------------------
   * Retry Bootstrap
   * -------------------------
   */

  const retryBootstrap = useCallback(() => {
    setBootstrapTerminal(false);
    setBootstrapNotice(null);
    setRetryToken((token) => token + 1);
  }, []);

  /**
   * -------------------------
   * Store Session
   * -------------------------
   */

  const storeSession = useCallback(
    (
      accessToken: string,
      refreshToken: string,
      sessionUser: SessionUser
    ) => {
      setTokens(accessToken, refreshToken);

      setAuthenticated(sessionUser);
      broadcastAuth(sessionUser);
    },
    [setAuthenticated]
  );

  /**
   * -------------------------
   * Logout
   * -------------------------
   */

  const logout = useCallback(async (): Promise<LogoutResult> => {
    if (!checkLogoutRateLimit()) {
      console.warn("Logout rate limit exceeded. Please wait before trying again.");
      // Companion issue: the throttle path intentionally does not clear
      // local state or broadcast — that UX is tracked separately. Either
      // way, the server session was not revoked, so report it honestly.
      return { serverRevoked: false };
    }

    let serverRevoked = true;

    try {
      await api.post(ENDPOINTS.auth.logout);
    } catch (error) {
      serverRevoked = false;
      logger.error("logout-request-failed", {
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      // Local state is always cleared, even when the server request fails —
      // refusing to clear would leave the UI stuck in an authenticated state
      // it can no longer trust. Callers are responsible for surfacing
      // `serverRevoked: false` to the user so they know the server session
      // may still be active (it will be re-probed via /auth/session on the
      // next bootstrap).
      clearSession();
      broadcastLogout();
    }

    return { serverRevoked };
  }, [clearSession]);

  /**
   * -------------------------
   * Memoized Context
   * -------------------------
   */

  const value = useMemo<SessionContextValue>(
    () => ({
      state,
      user,

      isAuthenticated:
        state === "authenticated",

      logout,

      storeSession,

      refreshSession,
    }),
    [
      state,
      user,
      logout,
      storeSession,
      refreshSession,
    ]
  );

  return (
    <SessionContext.Provider value={value}>
      {/* Issue #526 — non-blocking notice while bootstrap attempts stall. */}
      {bootstrapNotice && !bootstrapTerminal && (
        <div
          aria-live="polite"
          role="status"
          className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-amber-50/95 px-4 py-2 text-center text-sm text-amber-800 shadow-sm"
        >
          <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-amber-600 border-t-transparent" />
          {bootstrapNotice}
        </div>
      )}

      {/* Issue #526 — terminal bootstrap state: the session could not be
          established after all retries. Offer a real Retry action instead of
          an endless spinner. */}
      {bootstrapTerminal && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/95"
        >
          <div className="mx-auto w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 text-center shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900">
              Couldn’t restore your session
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              The network appears to be unreachable after several attempts.
              Your session data was left untouched — refresh or retry to
              continue.
            </p>
            <button
              type="button"
              onClick={retryBootstrap}
              className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-500"
            >
              Refresh page
            </button>
          </div>
        </div>
      )}

      {/* Issue #1172 — idle warning dialog with the remaining countdown. */}
      {idleWarning && state === "authenticated" && !bootstrapTerminal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Session expiring soon"
            aria-describedby="session-idle-warning-description"
            className="w-full max-w-sm rounded-xl border border-amber-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-semibold text-gray-900">
              Still there?
            </h2>
            <p
              id="session-idle-warning-description"
              className="mt-2 text-sm text-gray-600"
            >
              Your session will expire in{" "}
              {Math.max(1, Math.ceil(idleRemainingMs / 1_000))} seconds due to
              inactivity. Stay signed in to keep working.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button
                ref={staySignedInRef}
                type="button"
                onClick={staySignedIn}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Stay signed in
              </button>
              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-500"
              >
                Sign out now
              </button>
            </div>
          </div>
        </div>
      )}

      {children}
    </SessionContext.Provider>
  );
}

/**
 * -------------------------
 * Hook
 * -------------------------
 */

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error(
      "useSession must be used within SessionProvider"
    );
  }

  return context;
}