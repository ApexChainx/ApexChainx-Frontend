import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EmptyState } from "@/components/ui/empty-state";
import { EmptyStatePanel } from "@/features/sla-operations/components/EmptyStatePanel";

afterEach(() => cleanup());

describe("shared EmptyState (#1167)", () => {
  it("renders a labelled status region with variant and test id", () => {
    render(
      <EmptyState
        testId="list-empty"
        variant="no-results"
        title="No matching records"
        description="Adjust the filters and try again."
      />,
    );

    const region = screen.getByTestId("list-empty");
    expect(region).toHaveAttribute("role", "status");
    expect(region).toHaveAttribute("data-variant", "no-results");
    expect(region).toHaveAccessibleName("No matching records");
  });

  it("announces the error variant as an alert", () => {
    render(<EmptyState title="Could not load" variant="error" />);
    expect(screen.getByRole("alert", { name: "Could not load" })).toBeInTheDocument();
  });

  it("runs the optional action", () => {
    const onClick = vi.fn();
    render(<EmptyState title="Nothing here" action={{ label: "Reload", onClick }} />);

    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("keeps the legacy feature export compatible", () => {
    render(<EmptyStatePanel title="No outages" />);
    expect(screen.getByRole("status", { name: "No outages" })).toBeInTheDocument();
  });
});
