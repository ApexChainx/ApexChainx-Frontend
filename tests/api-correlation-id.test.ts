/** ApexChain Network Operations Intelligence Platform */
/**
 * Correlation ID propagation tests (Issue #1192).
 *
 * Covers:
 * - every request carries an X-Correlation-ID header,
 * - the session trace ID is generated once and reused,
 * - a backend supplied x-correlation-id is adopted so client and server logs
 *   share one trace,
 * - failed requests log the correlation ID.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import axios, { type InternalAxiosRequestConfig } from "axios";

import {
  api,
  adoptCorrelationId,
  CORRELATION_ID_HEADER,
  CORRELATION_ID_STORAGE_KEY,
  createCorrelationId,
  getCorrelationId,
} from "@/lib/api";
import { logger } from "@/lib/logger";

type Fulfilled = (config: unknown) => { headers: Record<string, unknown> };

/** Drive the request interceptor directly (single registered interceptor). */
function runRequestInterceptor(config: Record<string, unknown>): Record<string, unknown> {
  const { handlers } = api.interceptors.request as unknown as {
    handlers: Array<{ fulfilled: Fulfilled }>;
  };
  return handlers[0]!.fulfilled(config).headers;
}

function responseHandlers() {
  const { handlers } = api.interceptors.response as unknown as {
    handlers: Array<{
      fulfilled: (res: unknown) => unknown;
      rejected: (err: unknown) => Promise<unknown>;
    }>;
  };
  return handlers[0]!;
}

/** AxiosError-shaped rejection that is not retried (400 is not idempotent-safe). */
function makeError(status: number, headers: Record<string, string> = {}): unknown {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    config: { method: "post", url: "/outages", headers: {} },
    response: { status, data: {}, headers },
  });
}

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("request correlation IDs (#1192)", () => {
  it("attaches an X-Correlation-ID header to every request", () => {
    const headers = runRequestInterceptor({ headers: {} });
    expect(headers[CORRELATION_ID_HEADER]).toBeTruthy();
  });

  it("generates one session ID and reuses it", () => {
    const first = runRequestInterceptor({ headers: {} })[CORRELATION_ID_HEADER];
    const second = runRequestInterceptor({ headers: {} })[CORRELATION_ID_HEADER];

    expect(first).toBeTruthy();
    expect(first).toBe(second);
    expect(window.sessionStorage.getItem(CORRELATION_ID_STORAGE_KEY)).toBe(first);
  });

  it("reuses an ID another tab or earlier request already stored", () => {
    window.sessionStorage.setItem(CORRELATION_ID_STORAGE_KEY, "corr-existing");

    const headers = runRequestInterceptor({ headers: {} });

    expect(headers[CORRELATION_ID_HEADER]).toBe("corr-existing");
  });

  it("returns unique values from the ID generator", () => {
    expect(createCorrelationId()).not.toBe(createCorrelationId());
  });
});

describe("backend correlation ID adoption (#1192)", () => {
  it("stores the backend ID from a successful response", () => {
    const res = responseHandlers().fulfilled({
      data: {},
      status: 200,
      headers: { "x-correlation-id": "srv-trace-1" },
    });

    expect(res).toBeTruthy();
    expect(window.sessionStorage.getItem(CORRELATION_ID_STORAGE_KEY)).toBe("srv-trace-1");
    expect(getCorrelationId()).toBe("srv-trace-1");
  });

  it("stores the backend ID from a failed response and logs it", async () => {
    const errorSpy = vi.spyOn(logger, "error");

    await expect(
      responseHandlers().rejected(makeError(400, { "x-correlation-id": "srv-trace-2" })),
    ).rejects.toBeTruthy();

    expect(window.sessionStorage.getItem(CORRELATION_ID_STORAGE_KEY)).toBe("srv-trace-2");
    expect(errorSpy).toHaveBeenCalledWith(
      "api.request.failed",
      expect.objectContaining({ correlationId: "srv-trace-2", status: 400 }),
    );
  });

  it("falls back to the request ID when the backend sends none", async () => {
    adoptCorrelationId("client-trace-3");
    const errorSpy = vi.spyOn(logger, "error");

    const config = {
      method: "post",
      url: "/outages",
      headers: { [CORRELATION_ID_HEADER]: "client-trace-3" },
    } as unknown as InternalAxiosRequestConfig;

    await expect(
      responseHandlers().rejected(
        Object.assign(new Error("boom"), {
          isAxiosError: true,
          config,
          response: { status: 400, data: {}, headers: {} },
        }),
      ),
    ).rejects.toBeTruthy();

    expect(errorSpy).toHaveBeenCalledWith(
      "api.request.failed",
      expect.objectContaining({ correlationId: "client-trace-3" }),
    );
  });
});
