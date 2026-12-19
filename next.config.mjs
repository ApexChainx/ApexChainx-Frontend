
// @ts-check

import { withSentryConfig } from "@sentry/nextjs/config";

const isProduction = process.env.NODE_ENV === "production";

/**
 * CSP directives only accept bare origins, so normalise every configured URL
 * (and tolerate a relative path by resolving it against the app origin).
 */
function toOrigin(value, fallbackBase) {
  if (!value) return null;
  try {
    return new URL(value, fallbackBase).origin;
  } catch {
    return null;
  }
}

const appOrigin = toOrigin(
  process.env.NEXT_PUBLIC_APP_URL,
  "http://localhost:3000",
);

// Keep these fallbacks in sync with src/lib/config/env.ts. A relative API
// base is same-origin and therefore already covered by 'self'.
const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  (isProduction ? "/api/v1" : "http://localhost:8000/api/v1");
const apiOrigin = apiBaseUrl.startsWith("/")
  ? null
  : toOrigin(apiBaseUrl, appOrigin ?? "http://localhost:3000");

const horizonUrl =
  process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL?.trim() ||
  "https://horizon-testnet.stellar.org";
const horizonOrigin = toOrigin(horizonUrl, "https://horizon-testnet.stellar.org");

const usdRateUrl =
  process.env.NEXT_PUBLIC_USD_RATE_URL?.trim() ||
  "https://api.coingecko.com/api/v3/simple/price";
const usdRateOrigin = toOrigin(usdRateUrl, "https://api.coingecko.com");

// Issue #1168 — every browser fetch target must be listed here. The frontend
// talks to the backend, pings Horizon directly (src/hooks/useStellarHealth.ts)
// and, on mainnet, fetches USD rates from CoinGecko
// (src/hooks/useUsdRates.ts). Sentry is normally proxied through the
// same-origin /monitoring tunnel below; the ingest hosts are kept as a
// fallback for SDK transports that bypass the tunnel.
const connectSrc = [
  "'self'",
  apiOrigin,
  horizonOrigin,
  "https://horizon.stellar.org",
  "https://horizon-testnet.stellar.org",
  usdRateOrigin,
  "https://*.sentry.io",
  "https://*.ingest.sentry.io",
  // Next.js dev mode uses a websocket for HMR; production does not need it.
  ...(isProduction ? [] : ["ws:", "wss:"]),
].filter((value, index, list) => Boolean(value) && list.indexOf(value) === index);

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts and the theme script in
  // src/app/layout.tsx. `unsafe-eval` is only required by the dev runtime.
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src ${connectSrc.join(" ")}`,
  // Outage details embed OpenStreetMap (src/app/outages/[id]/page.tsx).
  "frame-src 'self' https://www.openstreetmap.org",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  "media-src 'self'",
  ...(isProduction ? ["upgrade-insecure-requests"] : []),
].join("; ");

/**
 * @type {import('next').NextConfig}
 **/
const nextConfig = {
  output: 'standalone',
  async headers() {
    return [
      {
        // Issue #1168 — enforce the CSP (and a small set of baseline hardening
        // headers) on every response. A header is required for directives such
        // as frame-ancestors, which browsers ignore in a <meta> tag.
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: process.env.CORS_ALLOWLIST || "",
          },
          {
            key: "Access-Control-Allow-Credentials",
            value: "true",
          },
        ],
      },
    ];
  },
};

export default withSentryConfig(
  nextConfig,
  {
    // For all available options, see:
    // https://github.com/getsentry/sentry-webpack-plugin#options

    // Suppresses source map uploading logs during build
    silent: true,
    org: "your-org",
    project: "your-project",
  },
  {
    // For all available options, see:
    // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    widenClientFileUpload: true,

    // Transpiles SDK to be compatible with IE11 (increases bundle size)
    transpileClientSDK: true,

    // Routes browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers (increases server load)
    tunnelRoute: "/monitoring",

    // Hides source maps from generated client bundles
    hideSourceMaps: true,

    // Automatically tree-shake Sentry logger statements to reduce bundle size
    disableLogger: true,

    // Enables automatic instrumentation of Vercel Cron Monitors.
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,
  }
);