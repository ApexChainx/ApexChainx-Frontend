import { getSafeDefault, sanitizeRedirect } from "@/lib/auth/redirect";

const KEY = "auth_redirect";

export function saveRedirect(path: string) {
  if (typeof window === "undefined") return;
  // Never persist an attacker-controlled value; sanitize at the write boundary.
  sessionStorage.setItem(KEY, sanitizeRedirect(path));
}

export function getRedirect() {
  if (typeof window === "undefined") return null;
  const stored = sessionStorage.getItem(KEY);
  if (!stored) return null;
  // Re-sanitize on read so tampering or stale values cannot trigger an
  // off-origin navigation.
  return sanitizeRedirect(stored);
}

/**
 * Return the safe destination for a successful login and clear it so a
 * subsequent login does not reuse a stale target.
 */
export function consumeRedirect() {
  const target = getRedirect() ?? getSafeDefault();
  clearRedirect();
  return target;
}

export function clearRedirect() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(KEY);
}