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

type FieldErrors = Partial<Record<"site_name" | "description" | "detected_at" | "affected_subscribers", string>>;

export default function NewOutagePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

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
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function validateForm(): FieldErrors {
    const errors: FieldErrors = {};
    if (!form.site_name.trim()) {
      errors.site_name = "Enter the site name, for example Lagos Node 1.";
    }
    if (!form.description.trim()) {
      errors.description = "Describe what failed and which service is affected.";
    }
    if (!form.detected_at) {
      errors.detected_at = "Choose the time when the outage was detected.";
    }
    if (form.affected_subscribers && Number(form.affected_subscribers) < 0) {
      errors.affected_subscribers = "Affected subscribers cannot be a negative number.";
    }
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("Fix the highlighted fields, then try again.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});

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
          type="button"
          onClick={handleLeave}
          className="text-sm text-slate-600 hover:text-slate-800"
        >
          ← Back to outages
        </button>
        <h1 className="text-2xl font-semibold text-slate-900">Create Outage</h1>
      </div>

      {error && (
        <div
          id="outage-create-error"
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-busy={submitting}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="outage-site-name" className="mb-1 block text-sm font-medium text-slate-700">
              Site Name <span className="text-red-500" aria-hidden="true">*</span>
            </label>
            <input
              className={`w-full rounded-md border px-3 py-2 text-sm ${fieldErrors.site_name ? "border-red-400" : "border-slate-200"}`}
              value={form.site_name}
              onChange={(e) => set("site_name", e.target.value)}
              placeholder="e.g. Lagos Node 1"
              aria-invalid={Boolean(fieldErrors.site_name)}
              aria-describedby={fieldErrors.site_name ? "site-name-error" : undefined}
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "outage-create-error" : undefined}
            />
            {fieldErrors.site_name && (
              <p id="site-name-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.site_name}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="outage-site-id" className="mb-1 block text-sm font-medium text-slate-700">Site ID</label>
            <input
              id="outage-site-id"
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              value={form.site_id}
              onChange={(e) => set("site_id", e.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="outage-severity" className="mb-1 block text-sm font-medium text-slate-700">Severity</label>
            <select
              id="outage-severity"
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
            <label htmlFor="outage-status" className="mb-1 block text-sm font-medium text-slate-700">Status</label>
            <select
              id="outage-status"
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
          <label htmlFor="outage-detected-at" className="mb-1 block text-sm font-medium text-slate-700">Detected At</label>
          <input
            id="outage-detected-at"
            type="datetime-local"
            className={`w-full rounded-md border px-3 py-2 text-sm ${fieldErrors.detected_at ? "border-red-400" : "border-slate-200"}`}
            value={form.detected_at}
            onChange={(e) => set("detected_at", e.target.value)}
            aria-invalid={Boolean(fieldErrors.detected_at)}
            aria-describedby={fieldErrors.detected_at ? "detected-at-error" : undefined}
          />
          {fieldErrors.detected_at && (
            <p id="detected-at-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.detected_at}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="outage-description" className="mb-1 block text-sm font-medium text-slate-700">
            Description <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <textarea
            className={`w-full rounded-md border px-3 py-2 text-sm ${fieldErrors.description ? "border-red-400" : "border-slate-200"}`}
            rows={3}
            maxLength={2000}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Describe the outage…"
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={fieldErrors.description ? "description-error" : undefined}
            required
            aria-invalid={error ? true : undefined}
            aria-describedby={
              [error ? "outage-create-error" : null, "outage-description-count"]
                .filter(Boolean)
                .join(" ")
            }
          />
          <div id="outage-description-count" className="text-right text-xs text-slate-600 mt-1">
            {form.description.length} / 2000
          </div>
          {fieldErrors.description && (
            <p id="description-error" className="mt-1 text-xs text-red-600">
              {fieldErrors.description}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="outage-affected-services" className="mb-1 block text-sm font-medium text-slate-700">
            Affected Services
          </label>
          <input
            id="outage-affected-services"
            className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            value={form.affected_services}
            onChange={(e) => set("affected_services", e.target.value)}
            placeholder="Comma-separated, e.g. DNS, VoIP"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="outage-affected-subscribers" className="mb-1 block text-sm font-medium text-slate-700">
              Affected Subscribers
            </label>
            <input
              id="outage-affected-subscribers"
              type="number"
              min={0}
              className={`w-full rounded-md border px-3 py-2 text-sm ${fieldErrors.affected_subscribers ? "border-red-400" : "border-slate-200"}`}
              value={form.affected_subscribers}
              onChange={(e) => set("affected_subscribers", e.target.value)}
              placeholder="Optional"
              aria-invalid={Boolean(fieldErrors.affected_subscribers)}
              aria-describedby={fieldErrors.affected_subscribers ? "affected-subscribers-error" : undefined}
            />
            {fieldErrors.affected_subscribers && (
              <p id="affected-subscribers-error" className="mt-1 text-xs text-red-600">
                {fieldErrors.affected_subscribers}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="outage-assigned-to" className="mb-1 block text-sm font-medium text-slate-700">Assigned To</label>
            <input
              id="outage-assigned-to"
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
