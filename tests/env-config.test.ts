/** ApexChain Frontend Test Suite */
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadEnvModule() {
  vi.resetModules();
  return import("@/lib/config/env");
}

describe("env config parsing", () => {
  it("uses safe defaults when optional values are unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NEXT_PUBLIC_STELLAR_NETWORK", "");
    vi.stubEnv("NEXT_PUBLIC_STELLAR_HORIZON_URL", "");
    vi.stubEnv("NEXT_PUBLIC_USDC_TOKEN_ADDRESS", "");
    vi.stubEnv("NEXT_PUBLIC_APEX_TOKEN_ADDRESS", "");
    vi.stubEnv("NEXT_PUBLIC_SLA_CONTRACT_ID", "");

    const { env } = await loadEnvModule();

    expect(env.API_BASE_URL).toBe("/api/v1");
    expect(env.APP_URL).toBe("https://app.apexchain.com");
    expect(env.STELLAR_NETWORK).toBe("testnet");
    expect(env.STELLAR_HORIZON_URL).toBe("https://horizon-testnet.stellar.org");
    expect(env.USDC_TOKEN_ADDRESS).toBe("");
    expect(env.APEX_TOKEN_ADDRESS).toBe("");
    expect(env.SLA_CONTRACT_ID).toBeUndefined();
  });

  it("trims configured values and strips trailing slashes", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", " https://api.example.com/ ");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", " https://app.example.com/// ");
    vi.stubEnv("NEXT_PUBLIC_STELLAR_NETWORK", " mainnet ");
    vi.stubEnv("NEXT_PUBLIC_STELLAR_HORIZON_URL", " https://horizon.example.com ");
    vi.stubEnv("NEXT_PUBLIC_USDC_TOKEN_ADDRESS", " GUSDC ");
    vi.stubEnv("NEXT_PUBLIC_APEX_TOKEN_ADDRESS", " GAPEX ");

    const { env } = await loadEnvModule();

    expect(env.API_BASE_URL).toBe("https://api.example.com");
    expect(env.API_REFRESH_URL).toBe("https://api.example.com/auth/refresh");
    expect(env.APP_URL).toBe("https://app.example.com");
    expect(env.STELLAR_NETWORK).toBe("mainnet");
    expect(env.STELLAR_HORIZON_URL).toBe("https://horizon.example.com");
    expect(env.USDC_TOKEN_ADDRESS).toBe("GUSDC");
    expect(env.APEX_TOKEN_ADDRESS).toBe("GAPEX");
  });

  it("uses local development defaults when explicit values are empty", async () => {
    const { resolveApiBaseUrl, resolveApiRefreshUrl, resolveAppUrl } =
      await loadEnvModule();

    expect(resolveApiBaseUrl("", "development")).toBe(
      "http://localhost:8000/api/v1",
    );
    expect(resolveApiRefreshUrl("", "development")).toBe(
      "http://localhost:8000/api/v1/auth/refresh",
    );
    expect(resolveAppUrl("", "development")).toBe("http://localhost:3000");
  });

  it("resolves canonical SLA contract ids by network", async () => {
    vi.stubEnv("NEXT_PUBLIC_SLA_CONTRACT_ID_TESTNET", "CTEST");
    vi.stubEnv("NEXT_PUBLIC_SLA_CONTRACT_ID_MAINNET", "CMAIN");

    const { resolveCanonicalSlaContractId } = await loadEnvModule();

    expect(resolveCanonicalSlaContractId("testnet")).toBe("CTEST");
    expect(resolveCanonicalSlaContractId(" MAINNET ")).toBe("CMAIN");
    expect(resolveCanonicalSlaContractId("unknown")).toBeUndefined();
  });
});
