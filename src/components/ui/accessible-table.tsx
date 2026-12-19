/** ApexChain Network Operations Intelligence Platform */
// Issue #1157: keyboard navigation and screen‑reader semantics are provided via onKeyDown handlers and row/column labeling.
"use client";

import type { KeyboardEvent, ReactNode } from "react";

interface AccessibleTableProps {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  caption?: string;
  busy?: boolean;
}

export function AccessibleTable({
  children,
  className,
  ariaLabel = "Data table",
  caption,
  busy,
}: AccessibleTableProps) {
  return (
    <div
      className={`overflow-x-auto ${className ?? ""}`}
      role="region"
      aria-label={ariaLabel}
      aria-busy={busy}
      tabIndex={0}
    >
      <table
        aria-label={caption ? undefined : ariaLabel}
        className="min-w-full divide-y divide-gray-200"
      >
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}

interface AccessibleTableHeadProps {
  children: ReactNode;
}

export function AccessibleTableHead({ children }: AccessibleTableHeadProps) {
  return <thead className="bg-gray-50">{children}</thead>;
}

interface AccessibleTableHeaderCellProps {
  children: ReactNode;
  sortable?: boolean;
  sortDirection?: "asc" | "desc";
  onSort?: () => void;
}

export function AccessibleTableHeaderCell({
  children,
  sortable,
  sortDirection,
  onSort,
}: AccessibleTableHeaderCellProps) {
  const ariaSort = sortable
    ? sortDirection === "asc"
      ? "ascending"
      : sortDirection === "desc"
        ? "descending"
        : "none"
    : undefined;

  const activateSort = () => {
    onSort?.();
  };

  return (
    <th
      scope="col"
      className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
        sortable ? "select-none" : ""
      }`}
      aria-sort={ariaSort}
      onClick={
        sortable
          ? (event) => {
              if (event.target === event.currentTarget) activateSort();
            }
          : undefined
      }
      onKeyDown={
        sortable
          ? (event: KeyboardEvent<HTMLTableCellElement>) => {
              if (
                event.target === event.currentTarget &&
                (event.key === "Enter" || event.key === " ")
              ) {
                event.preventDefault();
                activateSort();
              }
            }
          : undefined
      }
    >
      {sortable ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            activateSort();
          }}
          className="flex items-center gap-1 rounded text-left uppercase tracking-wider hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {children}
          {sortDirection && (
            <span aria-hidden="true">{sortDirection === "asc" ? "▲" : "▼"}</span>
          )}
        </button>
      ) : (
        <span className="flex items-center gap-1">{children}</span>
      )}
    </th>
  );
}

interface AccessibleTableBodyProps {
  children: ReactNode;
}

export function AccessibleTableBody({ children }: AccessibleTableBodyProps) {
  return <tbody className="bg-white divide-y divide-gray-200">{children}</tbody>;
}

interface AccessibleTableRowProps {
  children: ReactNode;
  onClick?: () => void;
  selected?: boolean;
}

export function AccessibleTableRow({
  children,
  onClick,
  selected,
}: AccessibleTableRowProps) {
  const isInteractive = Boolean(onClick);

  return (
    <tr
      className={
        isInteractive
          ? "cursor-pointer hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
          : ""
      }
      onClick={
        isInteractive
          ? (event) => {
              const target = event.target as HTMLElement;
              if (target.closest("a, button, input, select, textarea")) return;
              onClick?.();
            }
          : undefined
      }
      {...(isInteractive && {
        tabIndex: 0,
        role: "row",
        "aria-selected": selected,
      })}
      onKeyDown={
        isInteractive
          ? (event: KeyboardEvent<HTMLTableRowElement>) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
    >
      {children}
    </tr>
  );
}
