"use client";
/** ApexChain Network Operations Intelligence Platform */

import dynamic from "next/dynamic";

import type { PenaltiesRewardsChartProps } from "@/components/dashboard/PenaltiesRewardsChart";
import type { SLATrendChartProps } from "@/components/dashboard/SLATrendChart";

/**
 * Issue #1173 — defer the chart bundles until after the dashboard shell and
 * KPI cards have painted. The placeholder keeps the same heading as the real
 * chart so layout and accessible landmarks do not shift when the chunk lands.
 */
function ChartLoadingPlaceholder({ title }: { title: string }) {
  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
        {title}
      </h3>
      <div
        aria-hidden="true"
        className="h-[200px] animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
      />
    </div>
  );
}

export const LazySLATrendChart = dynamic<SLATrendChartProps>(
  () => import("@/components/dashboard/SLATrendChart"),
  {
    ssr: false,
    loading: () => <ChartLoadingPlaceholder title="SLA Compliance Trend" />,
  },
);

export const LazyPenaltiesRewardsChart = dynamic<PenaltiesRewardsChartProps>(
  () => import("@/components/dashboard/PenaltiesRewardsChart"),
  {
    ssr: false,
    loading: () => (
      <ChartLoadingPlaceholder title="Penalties vs Rewards Over Time" />
    ),
  },
);
