"use client";

import { useId, type ReactNode } from "react";

export type EmptyStateVariant = "empty" | "no-results" | "error";

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  disabled?: boolean | undefined;
}

export interface EmptyStateProps {
  title: string;
  description?: string | undefined;
  icon?: ReactNode | undefined;
  action?: EmptyStateAction | undefined;
  variant?: EmptyStateVariant | undefined;
  headingLevel?: 2 | 3 | 4 | undefined;
  children?: ReactNode | undefined;
  className?: string | undefined;
  id?: string | undefined;
  testId?: string | undefined;
}

const VARIANT_STYLES: Record<EmptyStateVariant, string> = {
  empty: "border-gray-300 text-gray-700 dark:border-gray-700 dark:text-gray-300",
  "no-results": "border-gray-300 text-gray-700 dark:border-gray-700 dark:text-gray-300",
  error: "border-red-300 text-red-800 dark:border-red-800 dark:text-red-200",
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  variant = "empty",
  headingLevel = 3,
  children,
  className = "",
  id,
  testId,
}: EmptyStateProps) {
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;

  return (
    <section
      id={id}
      role={variant === "error" ? "alert" : "status"}
      aria-labelledby={titleId}
      data-variant={variant}
      data-testid={testId}
      className={`flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center ${VARIANT_STYLES[variant]} ${className}`.trim()}
    >
      {icon ? (
        <div aria-hidden="true" className="text-3xl">
          {icon}
        </div>
      ) : null}
      <Heading id={titleId} className="text-base font-semibold">
        {title}
      </Heading>
      {description ? <p className="max-w-prose text-sm">{description}</p> : null}
      {children}
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          disabled={action.disabled ?? false}
          className="mt-2 rounded-md border px-3 py-1.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {action.label}
        </button>
      ) : null}
    </section>
  );
}

export default EmptyState;
