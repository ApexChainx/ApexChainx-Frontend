/** ApexChain Frontend Test Suite */
import { beforeEach, describe, expect, it } from "vitest";

import {
  clearSessionStorage,
  hasSessionFlag,
  LEGACY_TOKEN_STORAGE_KEYS,
  markSessionSeen,
  SESSION_FLAG_KEY,
  SESSION_FLAG_LEGACY_PREFIX,
  sweepLegacyTokenStorage,
} from "@/lib/session-storage";

describe("session storage policy (#1164)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("writes only a single non-sensitive session marker", () => {
    markSessionSeen();

    expect(window.localStorage.getItem(SESSION_FLAG_KEY)).toBe("1");
    expect(window.localStorage.length).toBe(1);
  });

  it("recognizes and migrates legacy per-user keyed markers", () => {
    window.localStorage.setItem(`${SESSION_FLAG_LEGACY_PREFIX}u1`, "1");

    expect(hasSessionFlag()).toBe(true);

    markSessionSeen();

    expect(window.localStorage.getItem(SESSION_FLAG_KEY)).toBe("1");
    expect(window.localStorage.getItem(`${SESSION_FLAG_LEGACY_PREFIX}u1`)).toBeNull();
  });

  it("sweeps legacy token keys from both local and session storage", () => {
    window.localStorage.setItem("theme", "dark");
    window.sessionStorage.setItem("noc_correlation_id", "corr-1");
    for (const key of LEGACY_TOKEN_STORAGE_KEYS) {
      window.localStorage.setItem(key, "secret-token");
      window.sessionStorage.setItem(key, "secret-token");
    }

    sweepLegacyTokenStorage();

    for (const key of LEGACY_TOKEN_STORAGE_KEYS) {
      expect(window.localStorage.getItem(key)).toBeNull();
      expect(window.sessionStorage.getItem(key)).toBeNull();
    }
    expect(window.localStorage.getItem("theme")).toBe("dark");
    expect(window.sessionStorage.getItem("noc_correlation_id")).toBe("corr-1");
  });

  it("clears session flags and legacy tokens without touching preferences", () => {
    window.localStorage.setItem("apexchain_user_preferences", "{}");
    window.localStorage.setItem("theme", "dark");
    window.localStorage.setItem(SESSION_FLAG_KEY, "1");
    window.localStorage.setItem(`${SESSION_FLAG_LEGACY_PREFIX}u1`, "1");
    window.localStorage.setItem("noc_access_token", "secret");
    window.sessionStorage.setItem("noc_refresh_token", "secret");

    clearSessionStorage();

    expect(window.localStorage.getItem(SESSION_FLAG_KEY)).toBeNull();
    expect(window.localStorage.getItem(`${SESSION_FLAG_LEGACY_PREFIX}u1`)).toBeNull();
    expect(window.localStorage.getItem("noc_access_token")).toBeNull();
    expect(window.sessionStorage.getItem("noc_refresh_token")).toBeNull();
    expect(window.localStorage.getItem("apexchain_user_preferences")).toBe("{}");
    expect(window.localStorage.getItem("theme")).toBe("dark");
  });
});
