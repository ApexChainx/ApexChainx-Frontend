/** ApexChain Frontend Test Suite */
import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { paymentDetailQueryKey } from "@/hooks/usePaymentDetail";
import {
  invalidateBulkImportRelatedCaches,
  invalidateDashboardCaches,
  invalidateOutageRelatedCaches,
} from "@/lib/cache-invalidation";
import { slaEventKeys } from "@/lib/query-keys";

function seed(client: QueryClient, key: readonly unknown[], value: unknown = {}) {
  client.setQueryData(key, value);
}

function isInvalidated(client: QueryClient, key: readonly unknown[]) {
  return client.getQueryState(key)?.isInvalidated;
}

describe("mutation cache invalidation helpers (Issue #1160)", () => {
  let client: QueryClient;

  beforeEach(() => {
    client = new QueryClient();
  });

  afterEach(() => {
    client.clear();
  });

  it("invalidates every filtered dashboard family variant", async () => {
    const filters = { severity: "critical", site: "lagos" };
    const keys = [
      slaEventKeys.dashboard(filters),
      slaEventKeys.dashboardCompare(filters),
      slaEventKeys.dashboardKpis(filters),
      slaEventKeys.dashboardTrends(filters),
    ];
    keys.forEach((key) => seed(client, key));

    await invalidateDashboardCaches(client);

    for (const key of keys) {
      expect(isInvalidated(client, key)).toBe(true);
    }
  });

  it("invalidates outage lists and all derived families after an outage mutation", async () => {
    const outageList = slaEventKeys.outages.list({ status: "open", page: 2 });
    const dashboard = slaEventKeys.dashboard({ site: "lagos" });
    const paymentList = slaEventKeys.payments.list({ status: "failed" });
    const paymentDetail = paymentDetailQueryKey("pay-1");
    const disputeList = slaEventKeys.disputes.list({ outage_id: "o1" });
    const slaCalc = slaEventKeys.sla.calculate({ outage_id: "o1" });

    seed(client, outageList);
    seed(client, dashboard);
    seed(client, paymentList);
    seed(client, paymentDetail);
    seed(client, disputeList);
    seed(client, slaCalc);

    await invalidateOutageRelatedCaches(client);

    for (const key of [
      outageList,
      dashboard,
      paymentList,
      paymentDetail,
      disputeList,
      slaCalc,
    ]) {
      expect(isInvalidated(client, key)).toBe(true);
    }
  });

  it("roots payment detail queries under the shared payments family", () => {
    const key = paymentDetailQueryKey("pay-1");
    const root = [...slaEventKeys.payments.all];

    expect(key).toEqual(slaEventKeys.payments.detail("pay-1"));
    expect([...key].slice(0, root.length)).toEqual(root);
  });

  it("invalidates bulk-import history and outage-derived caches after an import", async () => {
    const history = slaEventKeys.bulkImports.list({ page: 1 });
    const outageList = slaEventKeys.outages.list({ page: 1 });
    seed(client, history);
    seed(client, outageList);

    await invalidateBulkImportRelatedCaches(client);

    expect(isInvalidated(client, history)).toBe(true);
    expect(isInvalidated(client, outageList)).toBe(true);
  });
});
