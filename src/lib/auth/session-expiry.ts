/** ApexChain Network Operations Intelligence Platform */

/**
 * Issue #1172 — records why a session ended so the login screen can explain
 * the forced sign-out (idle timeout, expired cookie/token, missing permission)
 * and restore the return path afterwards.
 *
 * Stored in sessionStorage (per-tab) because the reason is meaningful only to
 * the tab that was signed out. Kept as a tiny external store so client
 * components can subscribe via `useSyncExternalStore` without prop drilling.
 */

export type SessionExpiryReason = "idle_timeout" | "session_expired" | "forbidden";

const STORAGE_KEY = "noc_session_expired_reason";

const VALID_REASONS = new Set<SessionExpiryReason>([
  "idle_timeout",
  "session_expired",
  "forbidden",
]);

const listeners = new Set<() => void>();

/**
 * Last value read from storage. `undefined` means "not hydrated yet" and
 * `null` means "known to have no expiry reason".
 */
let cachedReason: SessionExpiryReason | null | undefined;

function isSessionExpiryReason(value: unknown): value is SessionExpiryReason {
  return typeof value === "string" && VALID_REASONS.has(value as SessionExpiryReason);
}

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readFromStorage(): SessionExpiryReason | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return isSessionExpiryReason(raw) ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Snapshot getter for `useSyncExternalStore`. Caches the first browser read
 * so repeated renders receive a referentially stable primitive value.
 */
export function getSessionExpiryReason(): SessionExpiryReason | null {
  if (cachedReason !== undefined) return cachedReason;
  cachedReason = readFromStorage();
  return cachedReason;
}

/** Server snapshot: no browser storage exists during SSR. */
export function getServerSessionExpiryReason(): SessionExpiryReason | null {
  return null;
}

export function subscribeSessionExpiry(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Persist the reason a session was ended. Called before redirecting to the
 * login screen so the form can render an accurate notice.
 */
export function markSessionExpired(reason: SessionExpiryReason): void {
  cachedReason = reason;

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, reason);
    } catch {
      // Storage may be unavailable (private mode/quota). The in-memory value
      // still drives the current tab's login notice.
    }
  }

  notify();
}

/** Clear the stored reason once it has been surfaced or a fresh login begins. */
export function clearSessionExpiryReason(): void {
  cachedReason = null;

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Non-fatal — the cache is already cleared for this tab.
    }
  }

  notify();
}
