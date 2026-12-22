"use client";
/** ApexChain Network Operations Intelligence Platform */

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Issue #1159 — retry/backoff UI for transient API failures.
 *
 * The HTTP layer already retries idempotent requests with backoff, but once it
 * gives up the user-facing Retry buttons had no cooldown: an operator could
 * hammer the button while the backend was still shedding load. This hook adds
 * a client-side exponential cooldown, exposes the remaining seconds for a
 * "Retry in Ns" label, and keeps the button disabled while a retry is in
 * flight or cooling down.
 */

export const DEFAULT_RETRY_BASE_DELAY_MS = 1_000;
export const DEFAULT_RETRY_MAX_DELAY_MS = 16_000;

const MAX_BACKOFF_EXPONENT = 5;
const COOLDOWN_TICK_MS = 250;

/**
 * Pure exponential backoff calculation (0-based retry index) with a cap.
 * Extracted for deterministic unit tests.
 */
export function computeRetryDelay(
  retryIndex: number,
  baseDelayMs: number = DEFAULT_RETRY_BASE_DELAY_MS,
  maxDelayMs: number = DEFAULT_RETRY_MAX_DELAY_MS,
): number {
  const cappedIndex = Math.min(
    Math.max(0, Math.floor(retryIndex)),
    MAX_BACKOFF_EXPONENT,
  );
  const base = Math.max(0, baseDelayMs);
  const cap = Math.max(0, maxDelayMs);
  return Math.min(base * 2 ** cappedIndex, cap);
}

export interface RetryBackoffOptions {
  baseDelayMs?: number | undefined;
  maxDelayMs?: number | undefined;
}

export interface RetryBackoffState {
  /** Number of completed retries since the last reset. */
  attempt: number;
  /** True while `onRetry` is executing. */
  isPending: boolean;
  /** True while the backoff timer is still running. */
  isCoolingDown: boolean;
  /** Whole seconds left in the cooldown (0 when ready). */
  secondsRemaining: number;
  /** Run `onRetry` immediately unless a retry is already pending/cooling. */
  trigger: () => Promise<void>;
  /** Clear attempt count, pending state, and cooldown. */
  reset: () => void;
}

export function useRetryBackoff(
  onRetry: () => void | Promise<unknown>,
  options: RetryBackoffOptions = {},
): RetryBackoffState {
  const baseDelayMs = options.baseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS;
  const maxDelayMs = options.maxDelayMs ?? DEFAULT_RETRY_MAX_DELAY_MS;

  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  // Only meaningful once a cooldown exists; `trigger` seeds it with Date.now().
  const [now, setNow] = useState(0);

  const attemptRef = useRef(0);
  const pendingRef = useRef(false);
  const cooldownUntilRef = useRef(0);

  useEffect(() => {
    if (cooldownUntil <= 0) return;

    const interval = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= cooldownUntil) {
        cooldownUntilRef.current = 0;
        setCooldownUntil(0);
      }
    }, COOLDOWN_TICK_MS);

    return () => window.clearInterval(interval);
  }, [cooldownUntil]);

  const trigger = useCallback(async () => {
    if (pendingRef.current || Date.now() < cooldownUntilRef.current) return;

    pendingRef.current = true;
    setPending(true);

    try {
      await onRetry();
    } catch {
      // Callers surface their own error state; swallow here so a click
      // handler does not produce an unhandled rejection.
    } finally {
      pendingRef.current = false;
      setPending(false);

      const nextAttempt = attemptRef.current + 1;
      attemptRef.current = nextAttempt;
      setAttempt(nextAttempt);

      const delay = computeRetryDelay(nextAttempt - 1, baseDelayMs, maxDelayMs);
      const current = Date.now();
      const until = current + delay;
      cooldownUntilRef.current = until;
      setNow(current);
      setCooldownUntil(until);
    }
  }, [baseDelayMs, maxDelayMs, onRetry]);

  const reset = useCallback(() => {
    attemptRef.current = 0;
    pendingRef.current = false;
    cooldownUntilRef.current = 0;
    setAttempt(0);
    setPending(false);
    setCooldownUntil(0);
    setNow(Date.now());
  }, []);

  const isCoolingDown = cooldownUntil > 0 && cooldownUntil > now;
  const secondsRemaining = isCoolingDown
    ? Math.ceil((cooldownUntil - now) / 1_000)
    : 0;

  return {
    attempt,
    isPending: pending,
    isCoolingDown,
    secondsRemaining,
    trigger,
    reset,
  };
}
