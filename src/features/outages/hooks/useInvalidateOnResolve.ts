/** ApexChain Network Operations Intelligence Platform */
/**
 * Hook: useInvalidateOutageChange
 *
 * Issue #131 - Coordinate query invalidation across mutating flows.
 *
 * Resolving an outage from /outages/[id] should invalidate:
 *  - outages (list & detail)
 *  - dashboard-metrics (SLA compliance, penalties, rewards)
 *  - payments (list & detail)
 *  - disputes (list & detail)
 *
 * Issue #574 - Invalidate narrowly (current list filter + detail key) instead of
 * busting the entire SLA event family. Apply optimistic patches for the
 * resolved row so the visible UI updates without a refetch.
 *
 * Issue #1160 - Use the shared invalidation helper so dashboard keys are
 * invalidated by their params-independent roots (filtered keys are not
 * prefix-matched by `dashboard()` with an `undefined` filter segment) and so
 * the detail-page/manual mutation paths stay in sync with the hooks.
 */

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { invalidateOutageRelatedCaches } from "@/lib/cache-invalidation";

export function useInvalidateOutageChange() {
  const queryClient = useQueryClient();

  const invalidate = useCallback(
    () => invalidateOutageRelatedCaches(queryClient),
    [queryClient],
  );

  return invalidate;
}
