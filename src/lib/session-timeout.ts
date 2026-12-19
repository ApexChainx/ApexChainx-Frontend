/** ApexChain Network Operations Intelligence Platform */
/**
 * Issue #1172 — session timeout/reauth policy.
 *
 * Operators often leave a NOC dashboard open on a wall display or a shared
 * workstation. A session that never expires is a security risk, but a hard
 * logout with no warning is a UX failure: unsaved filter state disappears and
 * the operator has no idea why they were signed out.
 *
 * These constants define the shared idle policy used by `SessionProvider`:
 * - after `SESSION_IDLE_TIMEOUT_MS` of no activity the session is expired,
 * - during the final `SESSION_IDLE_WARNING_MS` the operator gets a warning
 *   dialog with a "Stay signed in" action.
 */

/** Sign out after 30 minutes without operator activity. */
export const SESSION_IDLE_TIMEOUT_MS = 30 * 60_000;

/** Show the reauth warning for the final 2 minutes. */
export const SESSION_IDLE_WARNING_MS = 2 * 60_000;

/** How often the provider checks the idle clock. */
export const SESSION_IDLE_CHECK_INTERVAL_MS = 5_000;

/**
 * Activity events that count as "the operator is still here". Kept in one
 * place so the provider and any future shell surface agree on what resets the
 * idle clock.
 */
export const SESSION_ACTIVITY_EVENTS = [
  "pointermove",
  "pointerdown",
  "keydown",
  "wheel",
  "scroll",
  "touchstart",
] as const;

export interface IdleStatus {
  /** Milliseconds left before the session expires (never negative). */
  remainingMs: number;
  /** True while the warning window is open. */
  shouldWarn: boolean;
  /** True once the idle budget has been exhausted. */
  expired: boolean;
}

/**
 * Pure idle-clock evaluation, extracted so the boundaries are unit-testable
 * without mounting the provider or driving fake timers through React.
 */
export function evaluateIdleStatus(
  lastActivityAt: number,
  now: number,
  timeoutMs: number = SESSION_IDLE_TIMEOUT_MS,
  warningMs: number = SESSION_IDLE_WARNING_MS,
): IdleStatus {
  const idleFor = Math.max(0, now - lastActivityAt);
  const remainingMs = Math.max(0, timeoutMs - idleFor);

  return {
    remainingMs,
    shouldWarn: remainingMs > 0 && remainingMs <= warningMs,
    expired: remainingMs === 0,
  };
}
