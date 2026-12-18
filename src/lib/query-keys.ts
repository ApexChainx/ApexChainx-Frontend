/** ApexChain Network Operations Intelligence Platform */
/**
 * Centralised query-key factory — SLA_EVENTS family
 *
 * Issue #131 — Coordinate query invalidation across mutating flows.
 *
 * Every mutation that changes an outage (resolve, update, delete, bulk ops)
 * should invalidate the entire SLA_EVENTS key family so that dashboards,
 * payment lists, and dispute panels always reflect the latest state.
 *
 * Usage:
 *   import { slaEventKeys } from "@/lib/query-keys";
 *   queryClient.invalidateQueries({ queryKey: slaEventKeys.all });
 *
 * Issue #416 — This is the canonical, project-wide query-key factory. See
 * docs/query-keys.md for the full conventions: how to add a new key
 * family, how prefix-matching invalidation works, and the test-based scan
 * (tests/query-key-literal-scan.test.ts) that fails the suite when a literal
 * key is introduced.
 *
 * Issue #623 — The former literal-key offenders (SLA config, dashboard
 * metrics/comparison, SLA disputes, webhooks, bulk-import history) now read
 * their keys from this factory, so invalidating `slaEventKeys.*` reaches
 * them as documented.
 *
 * Issue #624 — `stellarHealth` backs the settings page's Horizon health
 * poller, which moved from a hand-rolled useState+useEffect loop onto
 * React Query (`refetchInterval` replaces the bespoke setInterval).
 */

export const slaEventKeys = {
  /** The root key — invalidating this busts every cache below */
  all: ["sla-events"] as const,

  /** Dashboard analytics */
  dashboard: (filters?: object) =>
    ["sla-events", "dashboard", filters] as const,

  /**
   * Params-independent dashboard prefixes. Invalidation must use these roots
   * rather than `dashboard()` / `dashboardTrends()` etc., because the latter
   * append an `undefined` filters segment that fails to prefix-match real
   * filter variants (same trap as `outages.lists`).
   */
  dashboardAll: ["sla-events", "dashboard"] as const,
  dashboardCompareAll: ["sla-events", "dashboard-compare"] as const,
  dashboardKpisAll: ["sla-events", "dashboard-kpis"] as const,
  dashboardTrendsAll: ["sla-events", "dashboard-trends"] as const,

  /**
   * Dashboard analytics for the comparison window (issue #623 - replaces the
   * literal ["dashboard-metrics-compare", filters] key so the compare view
   * participates in shared invalidation).
   */
  dashboardCompare: (filters?: object) =>
    ["sla-events", "dashboard-compare", filters] as const,

  /**
   * Issue #606 - the dashboard renders as independent widgets, so the KPI
   * tiles and the trend charts own separate keys. Retrying one widget
   * refetches only its own request instead of re-running the whole page.
   */
  dashboardKpis: (filters?: object) =>
    ["sla-events", "dashboard-kpis", filters] as const,

  /** Issue #606 - trend-chart widget key; see `dashboardKpis`. */
  dashboardTrends: (filters?: object) =>
    ["sla-events", "dashboard-trends", filters] as const,

  /** SLA calculations & previews */
  sla: {
    all: ["sla-events", "sla"] as const,
    calculate: (params?: Record<string, unknown>) =>
      ["sla-events", "sla", "calculate", params] as const,
    preview: (params?: Record<string, unknown>) =>
      ["sla-events", "sla", "preview", params] as const,
  },

  /** Outages list & detail */
  outages: {
    all: ["sla-events", "outages"] as const,
    /**
     * Issue #571 — params-independent prefix covering *every* cached list
     * page. `list()` with no argument yields
     * `["sla-events", "outages", "list", undefined]`, and React Query's
     * prefix matcher compares segment-by-segment, so that trailing
     * `undefined` fails to match any real `list(params)` entry. Invalidate
     * this instead when the goal is "all list pages, whatever the filters".
     */
    lists: ["sla-events", "outages", "list"] as const,
    list: (params?: Record<string, unknown>) =>
      ["sla-events", "outages", "list", params] as const,
    detail: (id: string) => ["sla-events", "outages", id] as const,
  },

  /** Payments */
  payments: {
    all: ["sla-events", "payments"] as const,
    lists: ["sla-events", "payments", "list"] as const,
    list: (filters?: Record<string, unknown>) =>
      ["sla-events", "payments", "list", filters] as const,
    detail: (id: string) => ["sla-events", "payments", id] as const,
  },

  /**
   * Webhook endpoints and their delivery history (issue #597).
   *
   * Both the endpoint list and a single endpoint's deliveries live under the
   * shared `sla-events` prefix, so invalidating `webhooks.all` after a CRUD
   * mutation refreshes the deliveries panel too instead of leaving stale rows
   * visible next to the edited endpoint.
   */
  webhooks: {
    all: ["sla-events", "webhooks"] as const,
    list: (params?: Record<string, unknown>) =>
      ["sla-events", "webhooks", "list", params] as const,
    deliveries: (webhookId: string) =>
      ["sla-events", "webhooks", "deliveries", webhookId] as const,
  },

  /** SLA disputes */
  disputes: {
    all: ["sla-events", "disputes"] as const,
    list: (params?: Record<string, unknown>) =>
      ["sla-events", "disputes", "list", params] as const,
    detail: (id: string) => ["sla-events", "disputes", id] as const,
  },

  /** SLA configuration */
  config: ["sla-events", "config"] as const,

  /**
   * Bulk import history (issue #623 — replaces the literal
   * ["bulk-import-history"] key).
   */
  bulkImports: {
    all: ["sla-events", "bulk-imports"] as const,
    list: (params?: Record<string, unknown>) =>
      ["sla-events", "bulk-imports", "list", params] as const,
  },

  /**
   * Horizon network health probe (issue #624 — the settings page's stellar
   * health poller moved onto React Query; no family existed for it).
   */
  stellarHealth: ["sla-events", "stellar-health"] as const,
};

/**
 * Query-key factory — SESSION family
 *
 * Issue #532 — Centralise session-related React Query keys. All session
 * mutations (2FA setup/verify/disable) invalidate sessionKeys.all so the
 * user/session caches are refreshed consistently instead of scattering the
 * literal ["session"] key across hooks.
 *
 * The root "session" segment matches the key used pre-factory, so any
 * remaining literal ["session"] invalidation keeps working.
 */
export const sessionKeys = {
  /** The root key — invalidating this busts every session cache below */
  all: ["session"] as const,

  /** Current authenticated user data */
  me: ["session", "me"] as const,

  /** Two-factor authentication status/flags */
  twoFactor: ["session", "two-factor"] as const,
};
