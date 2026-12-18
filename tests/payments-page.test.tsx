/** ApexChain Frontend Test Suite */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PaymentPage from "@/app/payments/page";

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
const mockFetchPayment = vi.fn();
vi.mock("@/services/paymentService", () => ({
  fetchPayments: (...args: unknown[]) => mockFetchPayments(...args),
  fetchPayment: (...args: unknown[]) => mockFetchPayment(...args),
  exportPayments: vi.fn(),
  retryPayment: vi.fn(),
  reconcilePayment: vi.fn(),
}));

const payment = {
  id: "p1",
  outage_id: "o1",
  type: "reward",
  amount: 200,
  status: "completed",
  asset_code: "USDC",
  from_address: "GA",
  to_address: "GB",
  transaction_hash: "tx1",
  created_at: "2026-01-01T00:00:00Z",
  confirmed_at: null,
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PaymentPage />
    </QueryClientProvider>,
  );
}

describe("Payments page", () => {
  beforeEach(() => {
    mockFetchPayments.mockReset();
    mockFetchPayment.mockReset();
  });

  it("renders the payments table and status badge", async () => {
    mockFetchPayments.mockResolvedValue({ items: [payment], total: 1 });
    renderPage();
    expect(await screen.findByText("reward")).toBeInTheDocument();
    expect(screen.getByText("completed")).toBeInTheDocument();
    expect(screen.getByText("+$200")).toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    mockFetchPayments.mockResolvedValue({ items: [], total: 0 });
    renderPage();
    expect(await screen.findAllByText("No payments found")).toHaveLength(2);
  });

  it("shows the error state", async () => {
    mockFetchPayments.mockRejectedValue(new Error("fail"));
    renderPage();
    expect(await screen.findAllByText("Payments unavailable")).toHaveLength(2);
  });
});
