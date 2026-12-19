/** ApexChain Network Operations Intelligence Platform */
/**
 * Issue #1164 — client storage policy for session state.
 *
 * Authentication tokens (access/refresh JWTs) are held in memory only and
 * long-lived credentials live in the backend's httpOnly session cookies
 * (see `src/lib/api.ts`). Web Storage is readable by any script on the
 * origin, so this module only ever persists a non-sensitive boolean marker
 * (`noc_session_seen=1`) used to distinguish a first visit from a browser
 * that was previously authenticated.
 *
 * Nothing here stores tokens, user ids, emails, or session payloads. Legacy
 * keyed markers (`noc_session_seen:<userId>`) and legacy token keys left by
 * older releases are swept so they cannot linger across upgrades.
 */

/** Non-sensitive localStorage marker: this browser has authenticated before. */
export const SESSION_FLAG_KEY = "noc_session_seen";

/** Prefix used by older releases that keyed the marker by user id. */
export const SESSION_FLAG_LEGACY_PREFIX = `${SESSION_FLAG_KEY}:`;

/**
 * Exact legacy keys older builds used to persist tokens in Web Storage.
 * Tokens are intentionally absent from this list's write path — the sweep
 * below only removes them. Mirrors the legacy cookies swept in `api.ts`.
 */
export const LEGACY_TOKEN_STORAGE_KEYS: readonly string[] = [
  "access_token",
  "refresh_token",
  "accessToken",
  "refreshToken",
  "auth_token",
  "authToken",
  "noc_access_token",
  "noc_refresh_token",
  "apex_access_token",
  "apex_refresh_token",
  "apexchain_access_token",
  "apexchain_refresh_token",
];

const SESSION_FLAG_VALUE = "1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function getLocalStorage(): Storage | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage;
  } catch {
    // Storage may be unavailable (private browsing / blocked cookies).
    return null;
  }
}

function getSessionStorage(): Storage | null {
  if (!isBrowser()) return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function removeLegacyHandles(storage: Storage): void {
  try {
    for (const key of Object.keys(storage)) {
      if (key.startsWith(SESSION_FLAG_LEGACY_PREFIX)) {
        storage.removeItem(key);
      }
    }
  } catch {
    // Storage enumeration/removal can throw in restricted contexts.
  }
}

/**
 * True when this browser has a session marker, including the legacy
 * per-user-prefixed form. Reads only the non-sensitive marker; never tokens.
 */
export function hasSessionFlag(): boolean {
  const storage = getLocalStorage();
  if (!storage) return false;
  try {
    if (storage.getItem(SESSION_FLAG_KEY) === SESSION_FLAG_VALUE) return true;
    return Object.keys(storage).some((key) =>
      key.startsWith(SESSION_FLAG_LEGACY_PREFIX),
    );
  } catch {
    return false;
  }
}

/**
 * Persist the single non-sensitive "session seen" marker and drop any legacy
 * user-id-keyed markers. Never writes tokens, user ids, or user profiles.
 */
export function markSessionSeen(): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(SESSION_FLAG_KEY, SESSION_FLAG_VALUE);
  } catch {
    // Non-fatal — the in-memory session still works without the marker.
  }
  removeLegacyHandles(storage);
}

/**
 * Remove legacy token entries from localStorage and sessionStorage. Safe to
 * call on every bootstrap and logout; unrelated preferences (theme, locale,
 * user preferences, correlation ids) are left untouched.
 */
export function sweepLegacyTokenStorage(): void {
  for (const storage of [getLocalStorage(), getSessionStorage()]) {
    if (!storage) continue;
    try {
      for (const key of LEGACY_TOKEN_STORAGE_KEYS) {
        storage.removeItem(key);
      }
      removeLegacyHandles(storage);
    } catch {
      // Best effort cleanup in restricted storage contexts.
    }
  }
}

/**
 * Clear all session-owned Web Storage state on logout: the seen marker,
 * legacy keyed markers, and any legacy token storage entries.
 */
export function clearSessionStorage(): void {
  const storage = getLocalStorage();
  if (storage) {
    try {
      storage.removeItem(SESSION_FLAG_KEY);
    } catch {
      // Storage may be unavailable — non-fatal.
    }
    removeLegacyHandles(storage);
  }
  sweepLegacyTokenStorage();
}
