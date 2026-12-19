/** ApexChain Frontend Test Suite */
import { act, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OfflineBanner } from "@/components/shared/OfflineBanner";

const mockToast = vi.fn();
vi.mock("@/components/ui/toast", () => ({
  useToast: () => mockToast,
}));

const mockGetPending = vi.fn();
const mockReplay = vi.fn();
vi.mock("@/lib/mutation-queue", () => ({
  mutationQueue: {
    getPending: () => mockGetPending(),
    replay: () => mockReplay(),
  },
}));

const h = vi.hoisted(() => ({ updateCb: null as null | (() => void) }));
vi.mock("@/lib/register-sw", () => ({
  onUpdateAvailable: (cb: () => void) => {
    h.updateCb = cb;
    return vi.fn();
  },
}));

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { configurable: true, value });
}

describe("OfflineBanner", () => {
  beforeEach(() => {
    mockToast.mockReset();
    mockGetPending.mockReset();
    mockGetPending.mockReturnValue([]);
    mockReplay.mockReset();
    h.updateCb = null;
    setOnline(true);
  });

  it("renders nothing while online with no pending mutations", () => {
    const { container } = render(<OfflineBanner />);
    expect(container.firstChild).toBeNull();
  });

  it("shows the offline notice and announces it when the browser goes offline", () => {
    render(<OfflineBanner />);
    act(() => {
      setOnline(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(
      screen.getByText("You're offline. Changes will sync when reconnected."),
    ).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(
      "You're offline. Changes will sync when reconnected.",
      "info",
    );
  });

  it("announces reconnection and replays pending mutations", () => {
    render(<OfflineBanner />);
    act(() => {
      setOnline(true);
      window.dispatchEvent(new Event("online"));
    });
    expect(mockToast).toHaveBeenCalledWith("Connection restored", "success");
    expect(mockReplay).toHaveBeenCalledTimes(1);
  });

  it("shows the pending mutation count", () => {
    mockGetPending.mockReturnValue([{ idempotencyKey: "resolve-outage-1" }]);
    render(<OfflineBanner />);
    expect(
      screen.getByText("1 pending change will sync when online"),
    ).toBeInTheDocument();
  });

  it("shows the update banner when a new version is available", () => {
    render(<OfflineBanner />);
    act(() => {
      h.updateCb?.();
    });
    expect(screen.getByText("A new version is available.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
  });
});
