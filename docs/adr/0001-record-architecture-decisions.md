# 0001: Record Architecture Decision Records

- **Status:** accepted
- **Date:** 2026-07-24
- **Deciders:** ApexChain team

## Context

The codebase makes several architectural decisions that are not documented anywhere outside of code. New contributors cannot tell whether a change risks violating an existing decision.

## Decision

We will use Architecture Decision Records (ADRs) to document architectural decisions. Each ADR will follow the MADR template format.

## Considered Options

1. MADR template (chosen)
2. Markdown decision log
3. Wiki pages

## Decision Outcome

Chosen option: MADR template, because it is lightweight, widely used (CNCF, Kubernetes), and can be reviewed in pull requests.

## Links

- [MADR](https://adr.github.io/madr/)

## ADR Index

Follow-up ADRs use the same MADR format. See [TEMPLATE.md](./TEMPLATE.md) when
recording a new decision.

| ADR | Decision | Status | Notes |
|-----|----------|--------|-------|
| [0001](./0001-record-architecture-decisions.md) | Record architecture decisions | accepted | Establishes this ADR process |
| [0002](./0002-use-tanstack-query.md) | Use TanStack Query as server state cache | accepted | Query keys are centralized in `src/lib/query-keys.ts` |
| [0003](./0003-use-axios.md) | Use Axios as HTTP client | accepted | API client and interceptors live in `src/lib/api.ts` |
| [0004](./0004-use-app-router.md) | Use App Router with grouped routes | accepted | Pages live under `src/app`, including the `(auth)` route group |
| [0005](./0005-use-tailwind-and-radix.md) | Use Tailwind CSS 4 + Radix UI primitives | accepted | Shared UI primitives live in `src/components/ui` |
| [0006](./0006-use-localstorage-for-tokens.md) | Store JWT tokens in localStorage | deprecated | Superseded by the httpOnly cookie recommendation in issue #43; see also issue #44 for CSRF protection |
