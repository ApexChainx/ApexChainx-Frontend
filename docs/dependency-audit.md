# Third-Party Script and Dependency Audit (Issue #1169)

This audit covers direct runtime dependencies, bundled third-party scripts,
and third-party origins that the browser contacts. It is intentionally scoped
to the frontend manifest (`package.json`) and client code under `src/`.

## Removed packages

| Package | Previous range | Why removed |
| --- | --- | --- |
| `install` | `^0.13.0` | Not imported anywhere in `src/`, `scripts/`, tests, or configuration. It is a build-time helper package with no runtime purpose in this app. |
| `npm` | `^11.17.0` | Shipping the npm CLI as an application dependency bloats the install, adds a large maintenance/supply-chain surface, and is never imported by application code. |

No application code imported either package. Removing them from
`package.json` means future `npm install`/lockfile refreshes will stop
installing them.

## Retained dependencies reviewed

| Package | Used by | Notes |
| --- | --- | --- |
| `next` | App Router | Framework runtime. |
| `react`, `react-dom` | UI | Framework runtime. |
| `@tanstack/react-query` | `src/providers/react-query.tsx` and feature hooks | Server-state cache. |
| `@tanstack/react-table`, `@tanstack/react-virtual` | Tables / virtualized lists | Data grid behavior. |
| `axios` | `src/lib/api.ts` | Backend API client. |
| `@radix-ui/react-dropdown-menu` | `src/components/ui/dropdown-menu.tsx` | Accessible menu primitive. |
| `@radix-ui/react-slot` | `src/components/ui/button.tsx` | `asChild` composition. |
| `@sentry/nextjs` | Sentry configs and i18n missing-key reporting | Error/performance reporting. |
| `@sentry/browser` | `sentry.client.config.ts` | Used directly for `replayIntegration`; kept as an explicit dependency. |
| `driver.js` | `src/components/onboarding/OnboardingTour.tsx` | Bundled onboarding tour. |
| `class-variance-authority`, `clsx`, `tailwind-merge` | `src/components/ui/*`, `src/lib/utils.ts` | Styling utilities. |

## Third-party scripts in the browser

- There are no third-party `<Script>` tags or remote script bundles loaded by
  the app shell. All application code, including Sentry and driver.js, is
  bundled from npm dependencies.
- The only inline script is the first-party theme bootstrap in
  `src/app/layout.tsx`; Sentry is proxied through the same-origin
  `/monitoring` tunnel.
- The only third-party embed is the OpenStreetMap iframe on the outage detail
  page (`src/app/outages/[id]/page.tsx`). It is covered by the `frame-src`
  exception in [content-security-policy.md](./content-security-policy.md).

## Verification steps

1. Confirm no imports of the removed packages remain:

   ```bash
   grep -R "from ['\"]\(install\|npm\)['\"]\|require(['\"]\(install\|npm\)['\"]\)" src scripts tests next.config.mjs
   ```

   The command should produce no matches.
2. Review the dependency surface and known advisories with:

   ```bash
   npm audit --omit=dev
   npm ls --depth=0
   ```

3. After changing `package.json`, refresh `package-lock.json` with
   `npm install` in a normal contributor environment so the lockfile matches
   the manifest. (The lockfile was intentionally not regenerated as part of
   this audit commit.)

## Follow-up recommendations

- Add `npm audit --omit=dev` (or GitHub Dependency Review) to CI.
- Keep Dependabot enabled (`.github/dependabot.yml`) and review major-version
  bumps manually.
- Re-run this audit whenever a new third-party script, iframe, or runtime
  dependency is introduced.
