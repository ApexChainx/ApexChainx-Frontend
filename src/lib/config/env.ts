const DEFAULT_API_BASE = "/api/v1";
const DEFAULT_APP_URL = "https://app.apexchain.com";
const DEFAULT_DEV_APP_URL = "http://localhost:3000";
const DEFAULT_STELLAR_HORIZON = "https://horizon-testnet.stellar.org";
const DEFAULT_STELLAR_NETWORK = "testnet";

const REQUIRED_PRODUCTION_ENV_VARS = [
  "NEXT_PUBLIC_API_BASE_URL",
  "NEXT_PUBLIC_APP_URL",
] as const;

export type EnvSource = Record<string, string | undefined>;

function readProcessEnv(name: string): string | undefined {
  switch (name) {
    case "NEXT_PUBLIC_API_BASE_URL":
      return process.env.NEXT_PUBLIC_API_BASE_URL;
    case "NEXT_PUBLIC_APP_URL":
      return process.env.NEXT_PUBLIC_APP_URL;
    case "NEXT_PUBLIC_STELLAR_HORIZON_URL":
      return process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL;
    case "NEXT_PUBLIC_STELLAR_NETWORK":
      return process.env.NEXT_PUBLIC_STELLAR_NETWORK;
    case "NEXT_PUBLIC_SLA_CONTRACT_ID":
      return process.env.NEXT_PUBLIC_SLA_CONTRACT_ID;
    case "NEXT_PUBLIC_SLA_CONTRACT_ID_TESTNET":
      return process.env.NEXT_PUBLIC_SLA_CONTRACT_ID_TESTNET;
    case "NEXT_PUBLIC_SLA_CONTRACT_ID_MAINNET":
      return process.env.NEXT_PUBLIC_SLA_CONTRACT_ID_MAINNET;
    case "NEXT_PUBLIC_USDC_TOKEN_ADDRESS":
      return process.env.NEXT_PUBLIC_USDC_TOKEN_ADDRESS;
    case "NEXT_PUBLIC_APEX_TOKEN_ADDRESS":
      return process.env.NEXT_PUBLIC_APEX_TOKEN_ADDRESS;
    default:
      return undefined;
  }
}

function readEnv(name: string, source?: EnvSource): string | undefined {
  const value = source ? source[name] : readProcessEnv(name);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isAbsoluteHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isApiBaseUrl(value: string): boolean {
  if (value.startsWith("/")) {
    return !value.startsWith("//");
  }
  return isAbsoluteHttpUrl(value);
}

function validationError(name: string, value: string, expectation: string): Error {
  return new Error(
    `Invalid environment variable ${name}: "${value}". Expected ${expectation}.`,
  );
}

function trimTrailingSlashes(value: string): string {
  const trimmed = value.replace(/\/+$/, "");
  return trimmed || value;
}

function resolveHorizonUrl(value = readEnv("NEXT_PUBLIC_STELLAR_HORIZON_URL")): string {
  if (!value) {
    return DEFAULT_STELLAR_HORIZON;
  }
  if (!isAbsoluteHttpUrl(value)) {
    throw validationError(
      "NEXT_PUBLIC_STELLAR_HORIZON_URL",
      value,
      "an absolute http(s) URL",
    );
  }
  return trimTrailingSlashes(value);
}

function resolveStellarNetwork(value = readEnv("NEXT_PUBLIC_STELLAR_NETWORK")): string {
  if (!value) {
    return DEFAULT_STELLAR_NETWORK;
  }
  const normalized = value.toLowerCase();
  if (normalized !== "testnet" && normalized !== "mainnet") {
    throw validationError(
      "NEXT_PUBLIC_STELLAR_NETWORK",
      value,
      '"testnet" or "mainnet"',
    );
  }
  return normalized;
}

/**
 * Collect every configuration problem so operators see all missing or
 * malformed public variables in one failure instead of fixing them one at a
 * time.
 */
export function getEnvValidationErrors(
  source: EnvSource = process.env,
  environment = process.env.NODE_ENV,
): string[] {
  const errors: string[] = [];

  if (environment === "production") {
    for (const name of REQUIRED_PRODUCTION_ENV_VARS) {
      if (!readEnv(name, source)) {
        errors.push(`Missing required environment variable ${name}.`);
      }
    }
  }

  const apiBaseUrl = readEnv("NEXT_PUBLIC_API_BASE_URL", source);
  if (apiBaseUrl && !isApiBaseUrl(apiBaseUrl)) {
    errors.push(
      `Invalid environment variable NEXT_PUBLIC_API_BASE_URL: "${apiBaseUrl}". Expected an absolute http(s) URL or a path beginning with "/".`,
    );
  }

  const appUrl = readEnv("NEXT_PUBLIC_APP_URL", source);
  if (appUrl && !isAbsoluteHttpUrl(appUrl)) {
    errors.push(
      `Invalid environment variable NEXT_PUBLIC_APP_URL: "${appUrl}". Expected an absolute http(s) URL.`,
    );
  }

  const horizonUrl = readEnv("NEXT_PUBLIC_STELLAR_HORIZON_URL", source);
  if (horizonUrl && !isAbsoluteHttpUrl(horizonUrl)) {
    errors.push(
      `Invalid environment variable NEXT_PUBLIC_STELLAR_HORIZON_URL: "${horizonUrl}". Expected an absolute http(s) URL.`,
    );
  }

  const network = readEnv("NEXT_PUBLIC_STELLAR_NETWORK", source);
  if (network && network.toLowerCase() !== "testnet" && network.toLowerCase() !== "mainnet") {
    errors.push(
      `Invalid environment variable NEXT_PUBLIC_STELLAR_NETWORK: "${network}". Expected "testnet" or "mainnet".`,
    );
  }

  return errors;
}

/**
 * Fail fast with a clear, actionable message when required public env vars
 * are missing or supplied public URLs/values are malformed.
 */
export function validateEnv(
  source: EnvSource = process.env,
  environment = process.env.NODE_ENV,
): void {
  const errors = getEnvValidationErrors(source, environment);
  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n- ${errors.join("\n- ")}`);
  }
}

if (process.env.NODE_ENV === "production") {
  validateEnv();
}

export function resolveApiBaseUrl(
  value = readEnv("NEXT_PUBLIC_API_BASE_URL"),
  environment = process.env.NODE_ENV,
): string {
  if (value) {
    const normalized = trimTrailingSlashes(value.trim());
    if (!isApiBaseUrl(normalized)) {
      throw validationError(
        "NEXT_PUBLIC_API_BASE_URL",
        value,
        'an absolute http(s) URL or a path beginning with "/"',
      );
    }
    return normalized;
  }

  return environment === "development" ? "http://localhost:8000/api/v1" : DEFAULT_API_BASE;
}

export function resolveAppUrl(
  value = readEnv("NEXT_PUBLIC_APP_URL"),
  environment = process.env.NODE_ENV,
): string {
  if (value) {
    const normalized = trimTrailingSlashes(value.trim());
    if (!isAbsoluteHttpUrl(normalized)) {
      throw validationError("NEXT_PUBLIC_APP_URL", value, "an absolute http(s) URL");
    }
    return normalized;
  }

  return environment === "development" ? DEFAULT_DEV_APP_URL : DEFAULT_APP_URL;
}

export function resolveApiRefreshUrl(
  value = readEnv("NEXT_PUBLIC_API_BASE_URL"),
  environment = process.env.NODE_ENV,
): string {
  const base = resolveApiBaseUrl(value, environment);
  return `${base.replace(/\/$/, "")}/auth/refresh`;
}

export const env = {
  API_BASE_URL: resolveApiBaseUrl(),
  API_REFRESH_URL: resolveApiRefreshUrl(),

  /** Horizon RPC endpoint for Stellar network queries */
  STELLAR_HORIZON_URL: resolveHorizonUrl(),

  /** The Stellar network identifier (testnet | mainnet) */
  STELLAR_NETWORK: resolveStellarNetwork(),

  /**
   * SLA Calculator contract ID displayed on the wallet card for audit.
   * Deliberately left `undefined` when unset, so the wallet card renders an
   * explicit "not configured" state rather than a placeholder that could be
   * mistaken for a real Stellar contract address.
   */
  SLA_CONTRACT_ID: readEnv("NEXT_PUBLIC_SLA_CONTRACT_ID"),

  /**
   * Issue #640 - canonical (published) SLA Calculator contract id per network.
   *
   * These back the settings verification card, which compares the deployment's
   * `SLA_CONTRACT_ID` against the canonical value for its network. They are
   * deployment configuration rather than in-repo constants so the card can
   * reach its Verified state on mainnet once the published id is wired, and so
   * a missing id renders an explicit "not configured" state instead of being
   * compared against a placeholder.
   */
  SLA_CONTRACT_ID_TESTNET: readEnv("NEXT_PUBLIC_SLA_CONTRACT_ID_TESTNET"),
  SLA_CONTRACT_ID_MAINNET: readEnv("NEXT_PUBLIC_SLA_CONTRACT_ID_MAINNET"),

  /** USDC token address used for payment escrow */
  USDC_TOKEN_ADDRESS: readEnv("NEXT_PUBLIC_USDC_TOKEN_ADDRESS") || "",

  /** APEX token address */
  APEX_TOKEN_ADDRESS: readEnv("NEXT_PUBLIC_APEX_TOKEN_ADDRESS") || "",

  /** Application URL used for metadata and canonical links */
  APP_URL: resolveAppUrl(),
};

/** Stellar networks the settings card knows how to verify. */
export type CanonicalSlaNetwork = "testnet" | "mainnet";

/**
 * Resolve the canonical (published) SLA contract id for a network.
 *
 * Returns `undefined` for an unknown network, or for a known network whose
 * canonical id has not been configured - the card treats that as "cannot
 * verify" rather than guessing.
 */
export function resolveCanonicalSlaContractId(network: string): string | undefined {
  switch (network.trim().toLowerCase()) {
    case "testnet":
      return env.SLA_CONTRACT_ID_TESTNET;
    case "mainnet":
      return env.SLA_CONTRACT_ID_MAINNET;
    default:
      return undefined;
  }
}
