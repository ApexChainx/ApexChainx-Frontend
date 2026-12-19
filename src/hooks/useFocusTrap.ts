/** ApexChain Network Operations Intelligence Platform */
"use client";

import { RefObject, useEffect } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export interface FocusTrapOptions {
  initialFocus?: string | null;
  returnFocusRef?: RefObject<HTMLElement | null>;
  returnFocus?: HTMLElement | null;
}

/**
 * Traps focus within `containerRef` while `open` is true.
 * Restores focus to the trigger (or `returnFocusRef`) when the trap closes.
 * Closes on Escape via `onClose`.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  options?: FocusTrapOptions,
) {
  const initialFocus = options?.initialFocus ?? null;
  const returnFocusRef = options?.returnFocusRef;
  const returnFocus = options?.returnFocus ?? null;

  useEffect(() => {
    if (!open) return;

    const container = containerRef.current;
    if (!container) return;

    const trigger =
      returnFocusRef?.current ??
      returnFocus ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    const getFocusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.tabIndex !== -1 && !element.hasAttribute("disabled"),
      );

    const initialSelector = initialFocus?.trim();
    const initialTarget = initialSelector
      ? container.querySelector<HTMLElement>(initialSelector)
      : null;
    const firstFocusable = getFocusable()[0];
    (initialTarget ?? firstFocusable)?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = getFocusable();
      if (focusable.length === 0) return;

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function handleFocusIn(event: FocusEvent) {
      const target = event.target;
      if (!(target instanceof Node) || container.contains(target)) return;
      getFocusable()[0]?.focus();
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);

      const restoreTarget = returnFocusRef?.current ?? trigger;
      if (restoreTarget && document.contains(restoreTarget)) {
        restoreTarget.focus();
      }
    };
  }, [open, containerRef, onClose, initialFocus, returnFocusRef, returnFocus]);
}
