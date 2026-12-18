"use client";
/** ApexChain Network Operations Intelligence Platform */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { createOutage } from "@/services/outages";
import { invalidateOutageRelatedCaches } from "@/lib/cache-invalidation";
import {
  buildOutageCreatePayload,
  type NewOutageFormState,
} from "@/features/outages/outage-create-payload";
import type { Severity, OutageStatus } from "@/types/outages";
import {
  isFormDirty,
  useUnsavedChangesGuard,
} from "@/hooks/useUnsavedChangesGuard";

export default function NewOutagePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<NewOutageFormState>({
    site_name: "",
    site_id: "",
    severity: "medium",
    status: "open",
    detected_at: new Date().toISOString().slice(0, 16),
    description: "",
    affected_services: "",
    affected_subscribers: "",
    assigned_to: "",
  });

  const dirty = isFormDirty(form as unknown as Record<string, string>);
  const { confirmLeave, markClean } = useUnsavedChangesGuard(dirty);

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value } as NewOutageFormState));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.site_name.trim() || !form.description.trim()) {
      setError("Site name and description are required.");
      return;
    }

    setSubmitting(true);
    setError(null);

    // Issue #569 — no client-minted id. `createOutage` returns the canonical
    // server-assigned `OUT-` id, and that is what we navigate with and what
    // the detail query cache is keyed by.
    const payload = buildOutageCreatePayload(form);

    try {
      const outage = await createOutage(payload);
      markClean();
      void invalidateOutageRelatedCaches(queryClient);
      router.push(`/outages/${outage.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create outage.");
      setSubmitting(false);
    }
  }

  function handleLeave() {
    if (confirmLeave()) {
      router.push("/outages");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center gap-4">
        <button
          onClick={handleLeave}
          className="text-sm text-slate-600 hover:text-slate-800"
        >
          ← Back to outages
        </button>
        <h1 className="text-2xl font-semibold text-slate-900">Create Outage</h1>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Site Name <span className="text-red-500">*</span>
            </label>
            <input
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              value={form.site_name}
              onChange={(e) => set("site_name", e.target.value)}
              placeholder="e.g. Lagos Node 1"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Site ID</label>
            <input
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              value={form.site_id}
              onChange={(e) => set("site_id", e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Severity</label>
            <select
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              value={form.severity}
              onChange={(e) => set("severity", e.target.value)}
            >
              {(["critical", "high", "medium", "low"] as Severity[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
            <select
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="open">open</option>
              <option value="resolved">resolved</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Detected At</label>
          <input
            type="datetime-local"
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            value={form.detected_at}
            onChange={(e) => set("detected_at", e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            rows={3}
            maxLength={2000}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Describe the outage…"
            required
          />
          <div className="text-right text-xs text-slate-600 mt-1">
            {form.description.length} / 2000
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Affected Services
          </label>
          <input
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            value={form.affected_services}
            onChange={(e) => set("affected_services", e.target.value)}
            placeholder="Comma-separated, e.g. DNS, VoIP"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Affected Subscribers
            </label>
            <input
              type="number"
              min={0}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              value={form.affected_subscribers}
              onChange={(e) => set("affected_subscribers", e.target.value)}
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Assigned To</label>
            <input
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              value={form.assigned_to}
              onChange={(e) => set("assigned_to", e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleLeave}
            className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Creating…" : "Create Outage"}
          </button>
        </div>
      </form>
    </div>
  );
}
