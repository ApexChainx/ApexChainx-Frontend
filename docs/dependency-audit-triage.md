# Dependency Audit Triage

The `dependency-audit` workflow (`.github/workflows/dependency-audit.yml`) runs
`npm audit --audit-level=high` on a weekly schedule, on manual dispatch, and on
pull requests that change dependency manifests or the audit setup.

## What CI enforces

| Severity | CI behaviour |
| --- | --- |
| Critical / High | Fails the workflow. Must be fixed, patched or explicitly triaged before merge. |
| Moderate / Low | Reported in the job summary and artifact; tracked in the next dependency update. |
| Info | Informational only. |

Every run uploads the full `npm audit` JSON report as the
`dependency-audit-report` artifact and writes a severity summary to the
workflow run's summary page.

## Triage steps

1. **Reproduce locally** with the same Node/npm toolchain as CI:

   ```bash
   npm ci
   npm audit --audit-level=high
   ```

2. **Identify the dependency path.** Inspect the report artifact (`audit-report.json`)
   or run `npm ls <package-name>` to determine whether the vulnerable package is
   a direct dependency or a transitive dependency.
3. **Assess reachability.** Confirm whether the vulnerable code path is used by
   the frontend at runtime, at build time only, or not at all. Do not assume a
   dev-only advisory is harmless without checking the path.
4. **Patch or mitigate.**
   - Prefer upgrading the direct dependency to a fixed release.
   - For transitive issues, use an `overrides` entry in `package.json` only after
     confirming compatibility with the parent dependency.
   - Do not run `npm audit fix --force` as part of triage; review breaking
     changes before applying them.
5. **Verify.** Run the relevant checks after updating dependencies and commit the
   updated `package-lock.json` together with `package.json`.
6. **Document exceptions.** If no fix is available and the risk is accepted,
   record the advisory ID, affected package, impact/reachability analysis, and a
   review date in the pull request. Maintainers should revisit accepted
   exceptions on the next scheduled audit.

## Useful commands

```bash
npm audit --audit-level=high
npm audit --json > audit-report.json
npm ls <package-name>
npm audit fix
```

Never commit secrets, tokens, or internal registry credentials while resolving
an audit finding.
