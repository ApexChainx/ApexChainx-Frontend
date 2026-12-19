/** ApexChain Network Operations Intelligence Platform */
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearSessionExpiryReason,
  getServerSessionExpiryReason,
  getSessionExpiryReason,
  markSessionExpired,
  subscribeSessionExpiry,
} from "@/lib/auth/session-expiry";

describe("session expiry reason store (#1172)", () => {
  beforeEach(() => {
    clearSessionExpiryReason();
    window.sessionStorage.clear();
  });

  it("has no reason by default and uses a null server snapshot", () => {
    expect(getSessionExpiryReason()).toBeNull();
    expect(getServerSessionExpiryReason()).toBeNull();
  });

  it("marks, persists, notifies subscribers, and clears the reason", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSessionExpiry(listener);

    markSessionExpired("idle_timeout");
    expect(getSessionExpiryReason()).toBe("idle_timeout");
    expect(window.sessionStorage.getItem("noc_session_expired_reason")).toBe(
      "idle_timeout",
    );
    expect(listener).toHaveBeenCalledTimes(1);

    clearSessionExpiryReason();
    expect(getSessionExpiryReason()).toBeNull();
    expect(window.sessionStorage.getItem("noc_session_expired_reason")).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    markSessionExpired("session_expired");
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
