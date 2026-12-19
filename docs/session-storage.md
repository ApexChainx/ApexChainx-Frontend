# Session & token storage

Issue #1164 — how the frontend handles credentials in the browser.

## Credential storage

| Data | Where it lives | Readable by JavaScript? |
|------|----------------|-------------------------|
| Access / refresh tokens | In-memory module state in `src/lib/api.ts` | In-memory only; never persisted |
| Long-lived session | Backend-issued `httpOnly` cookies | No |
| Session-seen marker | `localStorage["noc_session_seen"] = "1"` | Yes — intentionally non-sensitive |

Tokens are **never** written to `localStorage`, `sessionStorage`, or
JavaScript-readable cookies. Any `localStorage` value can be read by an XSS
payload, so storing bearer/refresh tokens there is prohibited (see
`docs/adr/0006-use-localstorage-for-tokens.md`).

## What the session marker is

`src/lib/session-storage.ts` owns all session-related Web Storage reads and
writes:

- `hasSessionFlag()` — checks whether the browser previously authenticated.
  It also recognizes legacy per-user keys (`noc_session_seen:<userId>`).
- `markSessionSeen()` — writes only `noc_session_seen=1` and removes any
  legacy per-user-keyed marker so user ids no longer leak into storage keys.
- `sweepLegacyTokenStorage()` — removes known legacy token keys (for example
  `noc_access_token`, `access_token`) from both `localStorage` and
  `sessionStorage` on bootstrap and logout.
- `clearSessionStorage()` — clears the session marker and sweeps legacy
  token entries on logout without touching theme, locale, or preferences.

## Rules for contributors

1. Do not persist access tokens, refresh tokens, or raw auth responses in Web
   Storage or non-httpOnly cookies.
2. Do not store user ids, emails, or profile payloads in the session marker.
3. Keep cookie-only probes (`/auth/session`) free of bearer headers via
   `skipAuth` as described in `src/lib/api.ts`.
4. Clear session-owned storage on every logout path through
   `SessionProvider.clearSession()`.
