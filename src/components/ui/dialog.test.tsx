/** Issue #1154 — dialog accessibility contract. */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

function Example({
  open = true,
  onOpenChange = vi.fn(),
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Delete payment</DialogTitle>
        <DialogDescription>This cannot be undone.</DialogDescription>
        <button type="button">Confirm</button>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog accessibility (#1154)", () => {
  it("exposes a modal dialog labelled and described by its title and description", () => {
    render(<Example />);

    const dialog = screen.getByRole("dialog", { name: "Delete payment" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const describedBy = dialog.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy ?? "")).toHaveTextContent(
      "This cannot be undone.",
    );
  });

  it("moves initial focus to the dialog title when opened", () => {
    render(<Example />);

    expect(
      screen.getByRole("heading", { name: "Delete payment" }),
    ).toHaveFocus();
  });

  it("closes on Escape", () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("renders nothing when closed", () => {
    render(<Example open={false} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
