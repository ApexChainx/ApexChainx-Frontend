/** ApexChain Frontend Test Suite */
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AppError from "@/app/error";

const mockLoggerError = vi.fn();
vi.mock("@/lib/logger", () => ({
  logger: { error: (...args: unknown[]) => mockLoggerError(...args) },
}));

describe("route error boundary", () => {
  beforeEach(() => {
    mockLoggerError.mockReset();
  });

  it("renders the error message and logs the error details", () => {
    const error = Object.assign(new Error("Outage service failed"), {
      digest: "abc123",
    });
    render(<AppError error={error} reset={vi.fn()} />);

    expect(screen.getAllByText("Something went wrong")).toHaveLength(2);
    expect(screen.getByText("Outage service failed")).toBeInTheDocument();
    expect(mockLoggerError).toHaveBeenCalledWith(
      "error-boundary",
      expect.objectContaining({
        message: "Outage service failed",
        digest: "abc123",
      }),
    );
  });

  it("uses a fallback description when the error has no message", () => {
    const error = Object.assign(new Error(""), { digest: undefined });
    render(<AppError error={error} reset={vi.fn()} />);

    expect(
      screen.getByText("An unexpected error occurred while loading this page."),
    ).toBeInTheDocument();
  });

  it("calls reset when the recovery action is clicked", () => {
    const reset = vi.fn();
    render(<AppError error={new Error("Temporary failure")} reset={reset} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
