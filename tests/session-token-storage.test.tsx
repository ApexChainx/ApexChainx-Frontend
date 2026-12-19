/** ApexChain Frontend Test Suite */
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import { useSession } from "@/hooks/useSession";
import { SessionProvider } from "@/providers/session";

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockClearTokens = vi.fn();
const mockGetAccessToken = vi.fn();
const mockSetTokens = vi.fn();

vi.mock("@/lib/api", () => ({
  api: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
  clearTokens: () => mockClearTokens(),
  getAccessToken: () => mockGetAccessToken(),
  setTokens: (...args: unknown[]) => mockSetTokens(...args),
}));

vi.mock("@/lib/session-sync", () => ({ createSessionSync: () => null }));
vi.mock("@/lib/session-sse", () => ({ connectSessionSse: () => ({ close: () => {} }) }));
vi.mock("@/lib/session-heartbeat", () => ({ startHeartbeat: () => ({ stop: () => {} }) }));

const mockUser = {
  id: "u1",
  email: "operator@example.com",
  role: "engineer",
};

function renderSessionHook() {
  return renderHook(() => useSession(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <SessionProvider>{children}</SessionProvider>
    ),
  });
}

function storageDump(storage: Storage): string {
  return JSON.stringify(
    Object.keys(storage).map((key) => [key, storage.getItem(key)]),
  );
}

describe("SessionProvider token handling (#1164)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockReset();
    mockPost.mockReset();
    mockClearTokens.mockReset();
    mockGetAccessToken.mockReset();
    mockSetTokens.mockReset();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps access and refresh tokens out of Web Storage when storing a session", async () => {
    mockGetAccessToken.mockReturnValue(null);
    mockGet.mockRejectedValue(
      Object.assign(new Error("Request failed with status code 401"), {
        response: { status: 401, data: {} },
      }),
    );

    const { result } = renderSessionHook();

    await waitFor(() => {
      expect(result.current.state).toBe("unauthenticated");
    });

    act(() => {
      result.current.storeSession(
        "super-secret-access-token",
        "super-secret-refresh-token",
        mockUser,
      );
    });

    expect(mockSetTokens).toHaveBeenCalledWith(
      "super-secret-access-token",
      "super-secret-refresh-token",
    );
    expect(result.current.state).toBe("authenticated");
    expect(window.localStorage.getItem("noc_session_seen")).toBe("1");

    const local = storageDump(window.localStorage);
    const session = storageDump(window.sessionStorage);
    for (const value of [local, session]) {
      expect(value).not.toContain("super-secret-access-token");
      expect(value).not.toContain("super-secret-refresh-token");
      expect(value).not.toContain(mockUser.email);
      expect(value).not.toContain(mockUser.id);
    }
    expect(window.localStorage.getItem("noc_session_seen:u1")).toBeNull();
  });

  it("sweeps legacy token keys during bootstrap", async () => {
    mockGetAccessToken.mockReturnValue(null);
    window.localStorage.setItem("noc_access_token", "legacy-secret");
    window.sessionStorage.setItem("refresh_token", "legacy-refresh");
    mockGet.mockResolvedValue({ data: mockUser });

    const { result } = renderSessionHook();

    await waitFor(() => {
      expect(result.current.state).toBe("authenticated");
    });

    expect(window.localStorage.getItem("noc_access_token")).toBeNull();
    expect(window.sessionStorage.getItem("refresh_token")).toBeNull();
  });
});
