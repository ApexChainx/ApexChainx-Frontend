/** ApexChain Frontend Test Suite */
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ToastProvider, useToast } from "@/components/ui/toast";

function Trigger({ message = "Changes saved" }: { message?: string }) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast(message, "success")}>
      Show toast
    </button>
  );
}

function TwoTriggers() {
  const toast = useToast();
  return (
    <>
      <button type="button" onClick={() => toast("First toast", "info")}>
        First
      </button>
      <button type="button" onClick={() => toast("Second toast", "success")}>
        Second
      </button>
    </>
  );
}

function renderWithProvider(ui: React.ReactNode) {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("toast system", () => {
  it("renders a toast and announces it in the single polite live region", () => {
    renderWithProvider(<Trigger />);
    fireEvent.click(screen.getByRole("button", { name: "Show toast" }));

    expect(screen.getByText("Changes saved")).toBeInTheDocument();
    const log = screen.getByRole("log", { name: "Notifications" });
    expect(log).toHaveAttribute("aria-live", "polite");
    expect(log).toBeInTheDocument();
    expect(log).toHaveTextContent("Changes saved");
  });

  it("dismisses a toast when its dismiss button is clicked", () => {
    renderWithProvider(<Trigger />);
    fireEvent.click(screen.getByRole("button", { name: "Show toast" }));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(screen.queryByText("Changes saved")).not.toBeInTheDocument();
  });

  it("announces only the newest toast in the live region", () => {
    renderWithProvider(<TwoTriggers />);
    fireEvent.click(screen.getByRole("button", { name: "First" }));
    fireEvent.click(screen.getByRole("button", { name: "Second" }));

    const log = screen.getByRole("log", { name: "Notifications" });
    expect(log).toHaveTextContent("Second toast");
    expect(log).not.toHaveTextContent("First toast");
    expect(screen.getByText("First toast")).toBeInTheDocument();
    expect(screen.getByText("Second toast")).toBeInTheDocument();
  });

  it("auto-dismisses a toast after four seconds", () => {
    vi.useFakeTimers();
    renderWithProvider(<Trigger message="Temporary toast" />);
    act(() => {
      screen.getByRole("button", { name: "Show toast" }).click();
    });
    expect(screen.getByText("Temporary toast")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByText("Temporary toast")).not.toBeInTheDocument();
  });

  it("throws when useToast is used outside ToastProvider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Trigger />)).toThrow(
      "useToast must be used within ToastProvider",
    );
    consoleError.mockRestore();
  });
});
