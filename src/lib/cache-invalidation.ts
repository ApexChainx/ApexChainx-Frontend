import type { QueryClient } from "@tanstack/react-query";

import { slaEventKeys } from "@/lib/query-keys";

/**
 * Invalidate every dashboard variant regardless of its filter object.
 *
 * The dashboard families store filtered keys as `[..., filters]`; calling the
 * key builders with no arguments appends `undefined` and fails to match real
 * entries, so invalidation must use the params-independent roots.
 */
export function invalidateDashboardCaches(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: slaEventKeys.dashboardAll }),
    queryClient.invalidateQueries({ queryKey: slaEventKeys.dashboardCompareAll }),
    queryClient.invalidateQueries({ queryKey: slaEventKeys.dashboardKpisAll }),
    queryClient.invalidateQueries({ queryKey: slaEventKeys.dashboardTrendsAll }),
  ]).then(() => undefined);
}

/**
 * Mark every cache derived from outage state stale after a create, update,
 * resolve or delete. Used by both the React Query mutation hooks and the
 * hand-rolled detail/create flows so they cannot drift apart.
 */
export function invalidateOutageRelatedCaches(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: slaEventKeys.outages.lists }),
    invalidateDashboardCaches(queryClient),
    queryClient.invalidateQueries({ queryKey: slaEventKeys.payments.all }),
    queryClient.invalidateQueries({ queryKey: slaEventKeys.disputes.all }),
    queryClient.invalidateQueries({ queryKey: slaEventKeys.sla.all }),
  ]).then(() => undefined);
}

/**
 * A successful bulk import creates outages and a history record; both
 * families must be freshened before the operator navigates back.
 */
export function invalidateBulkImportRelatedCaches(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    invalidateOutageRelatedCaches(queryClient),
    queryClient.invalidateQueries({ queryKey: slaEventKeys.bulkImports.all }),
  ]).then(() => undefined);
}
