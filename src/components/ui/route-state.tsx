"use client";

import type { ReactNode } from "react";

import { Announcer } from "@/components/ui/live-region";
import { Skeleton } from "@/components/ui/skeleton";
import { RetryButton } from "@/components/ui/retry-button";

import {
  AlertTriangleIcon,
  RefreshCwIcon,
  RotateCcwIcon,
} from "@/components/ui/icons";

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

type ActionButtonProps = {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  variant?: "primary" | "secondary";
};

type BaseRouteStateProps = {
  title: string;
  description: string;
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** When true, marks the container as an assertive alert region. */
  role?: "alert";
};

type RouteEmptyStateProps = BaseRouteStateProps & {
  action?: ActionButtonProps;
};

type RouteErrorStateProps = BaseRouteStateProps & {
  primaryAction?: ActionButtonProps;
  secondaryAction?: ActionButtonProps;
};

export type RouteLoadingVariant = "page" | "table" | "cards" | "form";

type RouteLoadingStateProps = Pick<BaseRouteStateProps, "title" | "description"> & {
  variant?: RouteLoadingVariant | undefined;
};

/* -------------------------------------------------------------------------- */
/*                               Shared Wrapper                               */
/* -------------------------------------------------------------------------- */

function RouteStateContainer({
  title,
  description,
  icon,
  children,
  className = "",
  role,
}: BaseRouteStateProps) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center px-4 py-10">
      <div
        role={role}
        className={`w-full max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm ${className}`}
      >
        {icon ? (
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
            {icon}
          </div>
        ) : null}

        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          {title}
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          {description}
        </p>

        {children ? (
          <div className="mt-6">{children}</div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Shared Buttons                               */
/* -------------------------------------------------------------------------- */

function ActionButton({
  label,
  onClick,
  icon,
  variant = "primary",
}: ActionButtonProps) {
  const styles =
    variant === "primary"
      ? "bg-slate-900 text-white hover:bg-slate-800 border-transparent"
      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 ${styles}`}
    >
      {icon}
      {label}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Loading State                                 */
/* -------------------------------------------------------------------------- */

function LoadingSkeleton({ variant = "page" }: { variant?: RouteLoadingVariant }) {
  if (variant === "table") {
    return (
      <div aria-hidden="true" className="space-y-3">
        <div className="flex gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-3 flex-1" />
          ))}
        </div>
        {Array.from({ length: 5 }, (_, row) => (
          <div key={row} className="flex gap-3">
            {Array.from({ length: 4 }, (_, column) => (
              <Skeleton key={column} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-2 rounded-lg border border-slate-100 p-4">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-2 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "form") {
    return (
      <div aria-hidden="true" className="space-y-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
        <Skeleton className="h-9 w-28" />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="space-y-3">
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-5/6" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function RouteLoadingState({
  title,
  description,
  variant = "page",
}: RouteLoadingStateProps) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center px-4 py-10">
      <div
        aria-busy="true"
        data-variant={variant}
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <Announcer message={title} />
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
        <div className="mt-6">
          <LoadingSkeleton variant={variant} />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Empty State                                  */
/* -------------------------------------------------------------------------- */

export function RouteEmptyState({
  title,
  description,
  action,
  icon,
}: RouteEmptyStateProps) {
  return (
    <RouteStateContainer
      title={title}
      description={description}
      icon={icon}
      className="border-dashed border-slate-200 bg-slate-50"
    >
      <Announcer message={title} />
      {action ? (
        <ActionButton
          label={action.label}
          onClick={action.onClick}
          icon={action.icon}
          variant="secondary"
        />
      ) : null}
    </RouteStateContainer>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Error State                                  */
/* -------------------------------------------------------------------------- */

export function RouteErrorState({
  title,
  description,
  primaryAction,
  secondaryAction,
}: RouteErrorStateProps) {
  return (
    <RouteStateContainer
      title={title}
      description={description}
      role="alert"
      className="border-red-200"
      icon={
        <AlertTriangleIcon className="h-7 w-7 text-red-600" />
      }
    >
      <Announcer message={title} assertive />
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        {primaryAction ? (
          <RetryButton
            onRetry={primaryAction.onClick}
            label={primaryAction.label}
            ariaLabel={primaryAction.label}
            icon={
              primaryAction.icon ?? (
                <RotateCcwIcon className="h-4 w-4" />
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-transparent bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          />
        ) : null}

        {secondaryAction ? (
          <ActionButton
            label={secondaryAction.label}
            onClick={secondaryAction.onClick}
            icon={
              secondaryAction.icon ?? (
                <RefreshCwIcon className="h-4 w-4" />
              )
            }
            variant="secondary"
          />
        ) : null}
      </div>
    </RouteStateContainer>
  );
}