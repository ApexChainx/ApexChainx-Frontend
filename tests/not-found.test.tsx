/** ApexChain Frontend Test Suite */
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import NotFound from "@/app/not-found";

describe("NotFound route (#1165)", () => {
  it("renders an accessible branded 404 heading", () => {
    render(<NotFound />);

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Page not found" }),
    ).toBeInTheDocument();
  });

  it("offers recovery links back to the dashboard and outages", () => {
    render(<NotFound />);

    expect(screen.getByRole("link", { name: "Back to dashboard" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "View outages" })).toHaveAttribute("href", "/outages");
  });
});
