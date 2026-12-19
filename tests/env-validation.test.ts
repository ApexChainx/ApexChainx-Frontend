/** ApexChain Frontend Test Suite */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  getEnvValidationErrors,
  resolveApiBaseUrl,
  resolveApiRefreshUrl,
  resolveAppUrl,
  validateEnv,
} from "@/lib/config/env";

describe("public environment validation (Issue #1161)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reports every missing required variable in production", () => {
    const errors = getEnvValidationErrors({}, "production");

    expect(errors).toHaveLength(2);
    expect(errors.join("\n")).toContain("NEXT_PUBLIC_API_BASE_URL");
    expect(errors.join("\n")).toContain("NEXT_PUBLIC_APP_URL");
  });

  it("allows the development/test fallbacks when required vars are unset", () => {
    expect(getEnvValidationErrors({}, "development")).toEqual([]);
    expect(getEnvValidationErrors({}, "test")).toEqual([]);
  });

  it("accepts a complete valid production configuration", () => {
    expect(() =>
      validateEnv(
        {
          NEXT_PUBLIC_API_BASE_URL: "/api/v1",
          NEXT_PUBLIC_APP_URL: "https://app.apexchain.com",
        },
        "production",
      ),
    ).not.toThrow();
  });

  it("fails fast with a clear aggregate message when production vars are missing", () => {
    expect(() => validateEnv({}, "production")).toThrow(
      /Missing required environment variable NEXT_PUBLIC_API_BASE_URL/,
    );
    expect(() => validateEnv({}, "production")).toThrow(
      /Missing required environment variable NEXT_PUBLIC_APP_URL/,
    );
  });

  it("flags malformed public URLs and unsupported Stellar networks", () => {
    const errors = getEnvValidationErrors(
      {
        NEXT_PUBLIC_API_BASE_URL: "ftp://example.com/api",
        NEXT_PUBLIC_APP_URL: "not-a-url",
        NEXT_PUBLIC_STELLAR_HORIZON_URL: "horizon",
        NEXT_PUBLIC_STELLAR_NETWORK: "devnet",
      },
      "production",
    );

    expect(errors.join("\n")).toContain("NEXT_PUBLIC_API_BASE_URL");
    expect(errors.join("\n")).toContain("NEXT_PUBLIC_APP_URL");
    expect(errors.join("\n")).toContain("NEXT_PUBLIC_STELLAR_HORIZON_URL");
    expect(errors.join("\n")).toContain("NEXT_PUBLIC_STELLAR_NETWORK");
  });

  it("normalizes valid values and rejects malformed ones directly", () => {
    expect(resolveApiBaseUrl("https://api.example.com/api/v1/", "production")).toBe(
      "https://api.example.com/api/v1",
    );
    expect(resolveApiBaseUrl("/api/v1/", "production")).toBe("/api/v1");
    expect(resolveApiRefreshUrl("/api/v1/", "production")).toBe("/api/v1/auth/refresh");
    expect(resolveAppUrl("https://app.example.com/", "production")).toBe(
      "https://app.example.com",
    );

    expect(() => resolveApiBaseUrl("ftp://api.example.com", "production")).toThrow(
      /Invalid environment variable NEXT_PUBLIC_API_BASE_URL/,
    );
    expect(() => resolveAppUrl("relative/path", "production")).toThrow(
      /Invalid environment variable NEXT_PUBLIC_APP_URL/,
    );
  });
});
