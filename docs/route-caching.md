# Route Caching and Revalidation

Client-side queries use TanStack Query. The defaults live in
`src/providers/react-query.tsx`, and per-route freshness targets live in
`src/features/caching/route-cache.ts`.

## Policy by route

| Route | Fresh for | Kept in memory | Suggested revalidation |
|---|---|---|---|
| Dashboard | 30 seconds | 5 minutes | 30 seconds |
| Outages | 5 minutes | 10 minutes | 60 seconds |
| Payments | 30 seconds | 5 minutes | 30 seconds |
| Webhooks | 1 minute | 5 minutes | 60 seconds |
| Config | 5 minutes | 15 minutes | 5 minutes |

## Rules

- Use a short freshness window for operational data that changes often
  (dashboard metrics and payments).
- Use a longer window for list and configuration data that changes less often.
- React Query refetches stale data in the background; it does not show a
  loading shell when cached data is already available.
- Do not store user-specific responses in a shared, unkeyed cache.
- Next.js route segments that can be rendered on the server may export
  `revalidate` using the matching `revalidateSeconds` value.
