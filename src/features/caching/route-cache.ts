/**
 * Route-level caching policy for client data fetches.
 *
 * React Query handles in-memory caching per query (see
 * `src/providers/react-query.tsx`). This module records the intended
 * freshness window for each route so new queries can start from a shared,
 * documented policy instead of choosing arbitrary values.
 */

export type RouteCachePolicy = {
  /** How long cached data is considered fresh before a background refetch. */
  staleTimeMs: number;
  /** How long unused data stays in memory. */
  gcTimeMs: number;
  /** Suggested server revalidation interval in seconds, when applicable. */
  revalidateSeconds: number;
};

export const routeCachePolicies = {
  dashboard: {
    staleTimeMs: 30_000,
    gcTimeMs: 5 * 60_000,
    revalidateSeconds: 30,
  },
  outages: {
    staleTimeMs: 5 * 60_000,
    gcTimeMs: 10 * 60_000,
    revalidateSeconds: 60,
  },
  payments: {
    staleTimeMs: 30_000,
    gcTimeMs: 5 * 60_000,
    revalidateSeconds: 30,
  },
  webhooks: {
    staleTimeMs: 60_000,
    gcTimeMs: 5 * 60_000,
    revalidateSeconds: 60,
  },
  config: {
    staleTimeMs: 5 * 60_000,
    gcTimeMs: 15 * 60_000,
    revalidateSeconds: 300,
  },
} as const satisfies Record<string, RouteCachePolicy>;

export type CacheableRoute = keyof typeof routeCachePolicies;

export function getRouteCachePolicy(route: CacheableRoute): RouteCachePolicy {
  return routeCachePolicies[route];
}
