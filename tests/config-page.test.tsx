/** ApexChain Frontend Test Suite */
/** ApexChain Network Operations Intelligence Platform */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SlaConfigPage from "@/app/config/page";

const mockGet = vi.fn();
const mockPut = vi.fn();

vi.mock("@/lib/api", () => ({
  api: {
    get: (...args: unknown[]) => mockGet(...args),
    put: (...args: unknown[]) => mockPut(...args),
  },
  dedupeByKey: <T,>(_key: string, fetcher: () => Promise<T>) => fetcher(),
}));

// The page is hook-backed now, so it needs a query client in scope.
function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SlaConfigPage />
    </QueryClientProvider>,
  );
}

describe("SLA config page", () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPut.mockReset();
  });

  it("covers config load, validation, and save", async () => {
    mockGet.mockResolvedValue({
      data: {
        critical: {
          threshold_minutes: 30,
          penalty_per_minute: 10,
          reward_base: 150,
        },
        high: {
          threshold_minutes: 60,
          penalty_per_minute: 5,
          reward_base: 75,
        },
      },
    });
    mockPut.mockResolvedValue({
      data: {
        threshold_minutes: 45,
        penalty_per_minute: 10,
        reward_base: 200,
      },
    });

    renderPage();

    expect(await screen.findByText("Severity Service Level Agreements")).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith("/sla/config");
    expect(screen.getByText("critical")).toBeInTheDocument();

    const editButtons = screen.getAllByRole("button", { name: "Edit" });
    fireEvent.click(editButtons[0]!);

    const thresholdInput = screen.getByLabelText("Threshold (minutes)");
    const rewardInput = screen.getByLabelText("Reward Base");

    fireEvent.change(rewardInput, { target: { value: "-10" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(await screen.findByText("Values cannot be negative.")).toBeInTheDocument();
    expect(mockPut).not.toHaveBeenCalled();

    fireEvent.change(thresholdInput, { target: { value: "45" } });
    fireEvent.change(rewardInput, { target: { value: "200" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(mockPut).toHaveBeenCalledWith("/sla/config/critical", {
        threshold_minutes: 45,
        penalty_per_minute: 10,
        reward_base: 200,
      });
    });

    expect(await screen.findByText("45")).toBeInTheDocument();
    expect(screen.getByText("200")).toBeInTheDocument();
  });
});

describe("SLA config page states", () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPut.mockReset();
  });

  it("shows the empty state when no configurations are returned", async () => {
    mockGet.mockResolvedValue({ data: {} });
    renderPage();
    expect(await screen.findByText("Severity Service Level Agreements")).toBeInTheDocument();
    expect(screen.getByText("No configurations found.")).toBeInTheDocument();
  });

  it("shows the error state when loading fails", async () => {
    mockGet.mockRejectedValue(new Error("Config service unavailable"));
    renderPage();
    expect(await screen.findAllByText("Configuration unavailable")).toHaveLength(2);
    expect(screen.getByText("Config service unavailable")).toBeInTheDocument();
  });
});
