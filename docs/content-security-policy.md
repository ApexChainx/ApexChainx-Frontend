# Content Security Policy Baseline (Issue #1168)

The baseline CSP is served as an HTTP response header from
`next.config.mjs` for every route (`/:path*`). It is deliberately no longer a
`<meta http-equiv="Content-Security-Policy">` tag in `src/app/layout.tsx`:
directives such as `frame-ancestors` are ignored in a `<meta>` tag and only
take effect as a real header.

## Policy

The assembled policy is:

```text
default-src 'self';
script-src 'self' 'unsafe-inline';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self' data:;
connect-src 'self' <API origin> <Horizon origin> https://horizon.stellar.org
  https://horizon-testnet.stellar.org <USD rate origin>
  https://*.sentry.io https://*.ingest.sentry.io;
frame-src 'self' https://www.openstreetmap.org;
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
object-src 'none';
manifest-src 'self';
worker-src 'self' blob:;
media-src 'self'
```

In development, `connect-src` additionally allows `ws:`/`wss:` and
`script-src` additionally allows `'unsafe-eval'` for the Next.js dev/HMR
runtime. In production, `'unsafe-eval'` is omitted and
`upgrade-insecure-requests` is appended.

The same response also sets baseline hardening headers:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## Required exceptions and why

| Directive | Exception | Reason |
| --- | --- | --- |
| `script-src` | `'unsafe-inline'` | Next.js emits inline bootstrap/hydration scripts and the root layout injects the theme bootstrap script before paint. Replacing this with nonces requires per-request middleware and is a follow-up hardening step. |
| `script-src` | `'unsafe-eval'` (dev only) | Required by the Next.js development runtime. Not sent in production. |
| `style-src` | `'unsafe-inline'` | Tailwind/React inline style attributes and Next.js runtime style injection. |
| `img-src` | `data:`, `blob:` | Inline SVG/data URLs and client-generated blobs (for example exports). |
| `font-src` | `data:` | Self-hosted/embedded fonts. |
| `connect-src` | API origin, Horizon origins, USD rate origin, Sentry ingest hosts | The frontend calls the configured backend (`NEXT_PUBLIC_API_BASE_URL`), pings Horizon in `src/hooks/useStellarHealth.ts`, fetches USD rates in `src/hooks/useUsdRates.ts`, and reports errors to Sentry. Sentry traffic normally goes through the same-origin `/monitoring` tunnel configured in `next.config.mjs`; the ingest hosts are a fallback for SDK transports that bypass the tunnel. |
| `frame-src` | `https://www.openstreetmap.org` | The outage detail page embeds OpenStreetMap tile view in `src/app/outages/[id]/page.tsx`. |
| `worker-src` | `'self' blob:` | Service worker (`public/sw.js`) and any blob-backed workers. |

If new third-party origins are introduced, add the narrowest origin to the
relevant directive in `next.config.mjs` and document it here.

## Verification

1. Build/start the app through the normal deployment flow. (Do not run broad
   installs or builds as part of reviewing this document.)
2. Confirm the header is present on a document response:

   ```bash
   curl -sI http://localhost:3000/ | grep -i content-security-policy
   ```

3. Open DevTools -> Console and confirm there are no CSP violation reports on:
   `/`, `/outages`, an outage detail page with a location map, `/payments`, and
   `/setting`.
4. Confirm the legacy CSP `<meta>` tag is gone from the rendered HTML:

   ```bash
   curl -s http://localhost:3000/ | grep -i 'http-equiv="Content-Security-Policy"'
   ```

   The command should print nothing.
5. Confirm `frame-ancestors 'none'` is enforced (the header, unlike the meta
   tag, is honored by browsers).
