/** ApexChain Frontend Test Suite */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RegisterPage from "@/app/register/page";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const mockStoreSession = vi.fn();
vi.mock("@/hooks/useSession", () => ({
  useSession: () => ({ storeSession: mockStoreSession }),
}));
vi.mock("@/i18n/i18n", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const mockPost = vi.fn();
vi.mock("@/lib/api", () => ({
  api: { post: (...args: unknown[]) => mockPost(...args) },
}));

function fillForm(email: string, password: string, confirm: string) {
  fireEvent.change(screen.getByLabelText("auth.email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("auth.password"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("auth.confirmPassword"), { target: { value: confirm } });
}

function submitForm() {
  const form = screen.getByRole("button", { name: "auth.createAccount" }).closest("form");
  if (!form) throw new Error("form not found");
  fireEvent.submit(form);
}

describe("Register page", () => {
  beforeEach(() => {
    mockPost.mockReset();
    mockPush.mockReset();
    mockRefresh.mockReset();
    mockStoreSession.mockReset();
  });

  it("rejects mismatched passwords without calling the API", () => {
    render(<RegisterPage />);
    fillForm("user@example.com", "password123", "different123");
    submitForm();
    expect(screen.getByText("auth.passwordMismatch")).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("rejects passwords shorter than eight characters", () => {
    render(<RegisterPage />);
    fillForm("user@example.com", "short", "short");
    submitForm();
    expect(screen.getByText("auth.passwordTooShort")).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("registers, stores the auto-login session, and redirects home", async () => {
    const user = { id: "u1", email: "user@example.com" };
    mockPost.mockResolvedValue({
      data: { access_token: "access", refresh_token: "refresh", user },
    });

    render(<RegisterPage />);
    fillForm("user@example.com", "password123", "password123");
    submitForm();

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith("/auth/register", {
        email: "user@example.com",
        password: "password123",
      });
    });
    await waitFor(() => {
      expect(mockStoreSession).toHaveBeenCalledWith("access", "refresh", user);
    });
    expect(mockPush).toHaveBeenCalledWith("/");
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("shows the API error message when registration fails", async () => {
    mockPost.mockRejectedValue(new Error("Email already registered"));

    render(<RegisterPage />);
    fillForm("taken@example.com", "password123", "password123");
    submitForm();

    expect(await screen.findByText("Email already registered")).toBeInTheDocument();
    expect(mockStoreSession).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
