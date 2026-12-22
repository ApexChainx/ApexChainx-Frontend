"use client";
/** ApexChain Network Operations Intelligence Platform */

import type { ReactNode } from "react";
import { useRetryBackoff } from "@/hooks/useRetryBackoff";

export interface RetryButtonProps {
  onRetry: () => void | Promise<unknown>;
  label?: string;
  retryingLabel?: string;
  isRetrying?: boolean;
  disabled?: boolean;
  /** Stable accessible name so screen readers aren't re-announced every tick. */
  ariaLabel?: string;
  className?: string;
  icon?: ReactNode;
  baseDelayMs?: number | undefined;
  maxDelayMs?: number | undefined;
}

/**
 * Issue #1159 — shared Retry button with an exponential cooldown. While the
 * request is pending it shows "Retrying…"; afterwards it counts down
 * "Retry in Ns" and stays disabled until the cooldown elapses.
 */
export function RetryButton({
  onRetry,
  label = "Retry",
  retryingLabel = "Retrying…",
  isRetrying = false,
  disabled = false,
  ariaLabel,
  className = "",
  icon,
  baseDelayMs,
  maxDelayMs,
}: RetryButtonProps) {
  const { trigger, isPending, isCoolingDown, secondsRemaining } =
    useRetryBackoff(onRetry, { baseDelayMs, maxDelayMs });

  const busy = isRetrying || isPending;
  const visibleLabel = busy
    ? retryingLabel
    : isCoolingDown
      ? `Retry in ${secondsRemaining}s`
      : label;

  return (
    <button
      type="button"
      onClick={() => {
        void trigger();
      }}
      disabled={disabled || busy || isCoolingDown}
      aria-label={ariaLabel}
      aria-busy={busy || undefined}
      className={className}
    >
      {icon}
      <span>{visibleLabel}</span>
    </button>
  );
}

export default RetryButton;
