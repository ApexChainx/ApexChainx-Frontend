"use client";

import { useState } from "react";

import { useFilterPresets } from "@/hooks/useOutagesTableState";
import type { FilterPreset } from "@/lib/preferences";

interface SavedFiltersBarProps {
  severity?: string | undefined;
  status?: string | undefined;
  onApply: (preset: FilterPreset) => void;
}

/**
 * Lets operators save the current severity/status filters as a named view and
 * apply or remove saved views later.
 */
export default function SavedFiltersBar({
  severity,
  status,
  onApply,
}: SavedFiltersBarProps) {
  const { presets, savePreset, deletePreset } = useFilterPresets();
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setMessage("Enter a name for this view.");
      return;
    }
    savePreset({ name: trimmed, severity, status });
    setName("");
    setMessage(`Saved view "${trimmed}".`);
  }

  return (
    <form
      onSubmit={handleSave}
      className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <span className="font-medium text-slate-700 dark:text-slate-300">Saved views:</span>
      {presets.length === 0 ? (
        <span className="text-slate-500 dark:text-slate-400">None yet</span>
      ) : (
        presets.map((preset) => (
          <span
            key={preset.name}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 dark:border-slate-600 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => onApply(preset)}
              className="text-slate-700 hover:underline dark:text-slate-200"
            >
              {preset.name}
            </button>
            <button
              type="button"
              onClick={() => deletePreset(preset.name)}
              aria-label={`Delete saved view ${preset.name}`}
              className="text-slate-400 hover:text-red-600"
            >
              ×
            </button>
          </span>
        ))
      )}
      <span className="ml-auto flex items-center gap-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Save current filters as..."
          aria-label="Saved view name"
          className="w-44 rounded-md border border-slate-200 px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="submit"
          className="rounded-md border border-slate-300 px-3 py-1 text-sm font-medium text-slate-700 hover:bg-white dark:border-slate-600 dark:text-slate-200"
        >
          Save view
        </button>
      </span>
      {message && (
        <span role="status" className="basis-full text-xs text-slate-600 dark:text-slate-400">
          {message}
        </span>
      )}
    </form>
  );
}
