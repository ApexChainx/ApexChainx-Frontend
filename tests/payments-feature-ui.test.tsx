/** ApexChain Frontend Test Suite */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PaymentsView from "@/components/payments/payments-view";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/components/ui/toast", () => ({ useToast: () => vi.fn() }));

const mockFetchPayments = vi.fn();
vi.mock("@/services/paymentService", () => ({
  fetchPayments: (...args: unknown[]) => mockFetchPayments(...args),
  fetchPayment: vi.fn(),
  exportPayments: vi.fn(),
  retryPayment: vi.fn(),
  reconcilePayment: vi.fn(),
}));

const basePayment = {
  outage_id: "o1",
  asset_code: "USDC",
  from_address: "GA",
  to_address: "GB",
  transaction_hash: "tx1",
  created_at: "2026-01-01T00:00:00Z",
  confirmed_at: null,
};

function renderView() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PaymentsView />
    </QueryClientProvider>,
  );
}

describe("Payments feature UI", () => {
  beforeEach(() => {
    mockFetchPayments.mockReset();
  });

  it("renders status badges and signed amounts for each payment type", async () => {
    mockFetchPayments.mockResolvedValue({
      items: [
        { ...basePayment, id: "p1", type: "reward", amount: 200, status: "completed" },
        { ...basePayment, id: "p2", type: "penalty", amount: 50, status: "failed" },
        { ...basePayment, id: "p3", type: "reward", amount: 75, status: "pending" },
      ],
      total: 3,
    });

    renderView();

    expect(await screen.findByText("completed")).toBeInTheDocument();
    expect(screen.getByText("failed")).toBeInTheDocument();
    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByText("+$200")).toBeInTheDocument();
    expect(screen.getByText("-$50")).toBeInTheDocument();
    expect(screen.getByText("+$75")).toBeInTheDocument();
  });

  it("shows pagination controls and requests the next page", async () => {
    mockFetchPayments.mockResolvedValue({
      items: [{ ...basePayment, id: "p1", type: "reward", amount: 200, status: "completed" }],
      total: 25,
    });

    renderView();
    await screen.findByText("reward");

    expect(screen.getByText("Page 1 of 3 — 25 total")).toBeInTheDocument();
    const previous = screen.getByRole("button", { name: "Previous" });
    const next = screen.getByRole("button", { name: "Next" });
    expect(previous).toBeDisabled();
    expect(next).toBeEnabled();

    fireEvent.click(next);

    await waitFor(() => {
      expect(mockFetchPayments).toHaveBeenCalledTimes(2);
    });
    const secondCall = mockFetchPayments.mock.calls[1]?.[0] as
      | Record<string, unknown>
      | undefined;
    expect(secondCall?.page).toBe(2);
  });
});
