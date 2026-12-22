"use client";

import * as React from "react";

import { useFocusTrap } from "@/hooks/useFocusTrap";
import { cn } from "@/lib/utils";

interface DialogContextValue {
  titleId: string;
  descriptionId: string;
}

const DialogContext = React.createContext<DialogContextValue | null>(null);

interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
  /** Accessible name when the dialog has no DialogTitle. */
  "aria-label"?: string;
  /** Extra classes for the dialog panel. */
  className?: string;
}

function Dialog({
  open = false,
  onOpenChange,
  children,
  "aria-label": ariaLabel,
  className,
}: DialogProps) {
  const baseId = React.useId();
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  // Keep the close handler stable so re-renders do not retrigger the focus
  // trap (which would restore focus and immediately steal it back).
  const onOpenChangeRef = React.useRef(onOpenChange);
  React.useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  const handleClose = React.useCallback(() => {
    onOpenChangeRef.current?.(false);
  }, []);

  // Issue #1154 — trap focus inside the panel, close on Escape, and restore
  // focus to the trigger on close. The title is the initial focus target so
  // screen-reader users land on the dialog heading.
  useFocusTrap(panelRef, open, handleClose, {
    initialFocus: "[data-dialog-title]",
  });

  React.useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <DialogContext.Provider value={{ titleId, descriptionId }}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={(event) => {
          if (event.target === event.currentTarget) handleClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabel ? undefined : titleId}
          aria-describedby={descriptionId}
          className={cn(
            "w-full max-w-md rounded-xl bg-white p-6 shadow-xl",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </DialogContext.Provider>
  );
}

function DialogContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-4", className)} {...props} />;
}

function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-1.5", className)} {...props} />;
}

function DialogTitle({
  className,
  id,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  const context = React.useContext(DialogContext);

  return (
    <h2
      id={id ?? context?.titleId}
      data-dialog-title
      tabIndex={-1}
      className={cn("text-lg font-semibold text-slate-900", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  id,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  const context = React.useContext(DialogContext);

  return (
    <p
      id={id ?? context?.descriptionId}
      className={cn("text-sm text-slate-600", className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex justify-end gap-2 pt-2", className)} {...props} />;
}

export {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
};
