/** ApexChain Network Operations Intelligence Platform */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";

import {
  api,
  clearTokens,
  getAccessToken,
  setTokens,
} from "@/lib/api";
import {
  clearSessionExpiryReason,
  getSessionExpiryReason,
} from "@/lib/auth/session-expiry";

function responseErrorHandler(): (err: unknown) => Promise<unknown> {
  const { handlers } = api.interceptors.response as unknown as {
    handlers: Array<{ rejected: (e: unknown) => Promise<unknown> }>;
  };
  return handlers[0]!.rejected;
}

function makeAuthError(status: number, url: string, method = "get"): unknown {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    config: { headers: {}, method, url },
    response: { status, data: {}, headers: {} },
  });
}

describe("global 401/403 handling (#1158)", () => {
  beforeEach(() => {
    clearTokens();
    clearSessionExpiryReason();
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("does not treat a failed login 401 as an expired session", async () => {
    const postSpy = vi.spyOn(axios, "post");
    setTokens("access-1", "refresh-1");

    await expect(
      responseErrorHandler()(makeAuthError(401, "/auth/login", "post")),
    ).rejects.toMatchObject({ kind: "auth", status: 401 });

    expect(postSpy).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe("access-1");
    expect(getSessionExpiryReason()).toBeNull();
  });

  it("clears tokens, records forbidden, and saves the return path on 403", async () => {
    window.history.replaceState({}, "", "/outages?severity=high");
    setTokens("access-1", "refresh-1");

    await expect(
      responseErrorHandler()(makeAuthError(403, "/outages", "get")),
    ).rejects.toMatchObject({ kind: "auth", status: 403 });

    expect(getAccessToken()).toBeNull();
    expect(getSessionExpiryReason()).toBe("forbidden");
    expect(window.sessionStorage.getItem("auth_redirect")).toBe(
      "/outages?severity=high",
    );
  });
});
