"use client";

import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/date-time";
import { ConfirmDialog } from "@/components/payments/ConfirmDialog";
import { RouteEmptyState, RouteErrorState, RouteLoadingState } from "@/components/ui/route-state";
import { useRetryQueue } from "@/features/payments/hooks/useRetryQueue";
import type { Payment } from "@/types/payment";
import Link from "next/link";

/**
 * Issue #641 — the bulk retry is irreversible and touches many payments, so
 * it goes through the same typed-phrase gate as the other destructive payment
 * actions. The e2e journey types this exact phrase.
 */
export const BULK_RETRY_CONFIRM_PHRASE = "retry payments";

const statusStyles: Record<string, string> = {
  failed: "bg-red-100 text-red-700",
  pending: "bg-yellow-100 text-yellow-700",
};

const typeStyles: Record<string, string> = {
  reward: "bg-blue-100 text-blue-700",
  penalty: "bg-red-100 text-red-700",
};

export default function RetryQueueView() {
  const {
    query,
    selectedIds,
    retryingIds,
    retryError,
    bulkRetrying,
    showConfirmDialog,
    setShowConfirmDialog,
    rowStatus,
    handleRetry,
    handleBulkRetry,
    toggleSelectAll,
    toggleSelect,
  } = useRetryQueue();

  const { data, isLoading, isError, error: queryError } = query;

  const loading = isLoading;
  const error = isError ? (queryError?.message ?? "Failed to load failed payments.") : null;

  const items = data?.items ?? [];
  const failedCount = items.filter((payment) => rowStatus(payment) === "failed").length;
  const pendingCount = items.filter((payment) => rowStatus(payment) === "pending").length;

  const cell = "px-4 py-3 text-sm";

  return (
    <div className="space-y-4 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Payment Retry Queue</h1>
          <p className="text-sm text-gray-600 mt-1">
            Failed payments from the last 7 days
            {!loading && !error && (
              <>
                {" · "}
                <span data-testid="retry-queue-summary">
                  {failedCount} failed · {pendingCount} pending
                </span>
              </>
            )}
          </p>
        </div>
        {selectedIds.size > 0 && (
          <Button 
            onClick={() => setShowConfirmDialog(true)}
            disabled={bulkRetrying}
          >
            {bulkRetrying ? "Retrying..." : `Bulk Retry (${selectedIds.size})`}
          </Button>
        )}
      </div>

      {retryError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {retryError}
        </div>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500 w-12`}>
                <input 
                  type="checkbox" 
                  checked={data ? selectedIds.size === data.items.length && data.items.length > 0 : false}
                  onChange={toggleSelectAll}
                  className="rounded border-gray-300"
                />
              </th>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500`}>Outage</th>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500`}>Type</th>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500`}>Amount</th>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500`}>Date</th>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500`}>Asset</th>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500`}>Status</th>
              <th className={`${cell} text-xs font-semibold uppercase tracking-wide text-gray-500`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="p-0">
                <RouteLoadingState title="Loading failed payments" description="Retrieving payments that need to be retried." />
              </td></tr>
            ) : error ? (
              <tr><td colSpan={8} className="p-0">
                <RouteErrorState title="Payments unavailable" description={error} primaryAction={{ label: "Reload page", onClick: () => window.location.reload() }} />
              </td></tr>
            ) : !data || data.items.length === 0 ? (
              <tr><td colSpan={8} className="p-0">
                <RouteEmptyState title="No failed payments" description="There are no failed payments from the last 7 days." />
              </td></tr>
            ) : data.items.map((payment: Payment) => {
              const status = rowStatus(payment);
              const isRetrying = retryingIds.has(payment.id);

              return (
              <tr
                key={payment.id}
                className="border-t transition-colors hover:bg-gray-50"
                aria-busy={isRetrying}
              >
                <td className={cell}>
                  <input 
                    type="checkbox" 
                    checked={selectedIds.has(payment.id)}
                    onChange={() => toggleSelect(payment.id)}
                    aria-label={`Select payment ${payment.id}`}
                    className="rounded border-gray-300"
                  />
                </td>
                <td className={`${cell} font-mono text-gray-700`}>
                  {payment.outage_id ? (
                    <Link
                      href={`/outages/${payment.outage_id}`}
                      className="text-blue-600 hover:underline underline-offset-2"
                    >
                      {payment.outage_id}
                    </Link>
                  ) : (
                    <span className="italic text-gray-400">—</span>
                  )}
                </td>
                <td className={cell}>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${typeStyles[payment.type]}`}>
                    {payment.type}
                  </span>
                </td>
                <td className={`${cell} font-semibold ${payment.type === "penalty" ? "text-red-700" : "text-green-700"}`}>
                  {payment.type === "penalty" ? "-" : "+"}${payment.amount.toLocaleString()}
                </td>
                <td className={`${cell} text-gray-600`}>
                  {formatDate(payment.created_at)}
                </td>
                <td className={`${cell} font-mono text-gray-500`}>{payment.asset_code}</td>
                <td className={cell}>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${statusStyles[status] ?? "bg-gray-100 text-gray-500"}`}>
                    {status}
                  </span>
                </td>
                <td className={cell}>
                  <Button
                    size="sm"
                    onClick={() => handleRetry(payment.id)}
                    disabled={isRetrying}
                  >
                    {isRetrying ? "Retrying..." : "Retry"}
                  </Button>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={showConfirmDialog}
        title={`Retry ${selectedIds.size} payment${selectedIds.size === 1 ? "" : "s"}?`}
        message={
          `Each of the ${selectedIds.size} selected payment${selectedIds.size === 1 ? "" : "s"} will be ` +
          "submitted for retry exactly once. This action cannot be undone."
        }
        confirmPhrase={BULK_RETRY_CONFIRM_PHRASE}
        confirmLabel="Confirm retry"
        loading={bulkRetrying}
        onConfirm={handleBulkRetry}
        onCancel={() => setShowConfirmDialog(false)}
      />
    </div>
  );
}
