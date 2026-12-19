/** ApexChain Network Operations Intelligence Platform */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RetryButton } from "@/components/ui/retry-button";
import {
  computeRetryDelay,
  DEFAULT_RETRY_BASE_DELAY_MS,
  DEFAULT_RETRY_MAX_DELAY_MS,
} from "@/hooks/useRetryBackoff";

describe("computeRetryDelay (#1159)", () => {
  it("doubles from the base delay and caps at the maximum", () => {
    expect(computeRetryDelay(0, 1_000, 8_000)).toBe(1_000);
    expect(computeRetryDelay(1, 1_000, 8_000)).toBe(2_000);
    expect(computeRetryDelay(2, 1_000, 8_000)).toBe(4_000);
    expect(computeRetryDelay(3, 1_000, 8_000)).toBe(8_000);
    expect(computeRetryDelay(10, 1_000, 8_000)).toBe(8_000);
  });

  it("uses safe defaults and treats invalid attempts as the first retry", () => {
    expect(computeRetryDelay(0)).toBe(DEFAULT_RETRY_BASE_DELAY_MS);
    expect(computeRetryDelay(100)).toBe(DEFAULT_RETRY_MAX_DELAY_MS);
    expect(computeRetryDelay(-2, 1_000, 8_000)).toBe(1_000);
  });
});

describe("RetryButton (#1159)", () => {
  it("runs the retry, disables while cooling down, and shows the countdown", async () => {
    const onRetry = vi.fn().mockResolvedValue(undefined);

    render(
      <RetryButton
        onRetry={onRetry}
        label="Retry"
        ariaLabel="Retry"
        baseDelayMs={5_000}
        maxDelayMs={5_000}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Retry in 5s")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();
  });

  it("shows a pending state until the retry settles", async () => {
    let resolveRetry: (() => void) | undefined = undefined;
    const onRetry = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveRetry = resolve;
        }),
    );

    render(
      <RetryButton
        onRetry={onRetry}
        label="Retry"
        ariaLabel="Retry"
        baseDelayMs={5_000}
        maxDelayMs={5_000}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(screen.getByText("Retrying…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();

    resolveRetry?.();
    await waitFor(() =>
      expect(screen.getByText("Retry in 5s")).toBeInTheDocument(),
    );
  });
});
