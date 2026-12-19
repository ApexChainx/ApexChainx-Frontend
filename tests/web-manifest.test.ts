/** ApexChain Frontend Test Suite */
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ locale: null as string | null }));

vi.mock("next/headers", () => ({
  headers: async () => ({
    get: (name: string) => (name === "preferred-locale" ? h.locale : undefined),
  }),
}));

import manifest from "@/app/manifest";

describe("web manifest", () => {
  beforeEach(() => {
    h.locale = null;
  });

  it("returns the English manifest by default with valid icon references", async () => {
    const result = await manifest();

    expect(result.name).toBe("ApexChain — Network Operations Intelligence");
    expect(result.short_name).toBe("ApexChain");
    expect(result.lang).toBe("en-US");
    expect(result.start_url).toBe("/");
    expect(result.scope).toBe("/");
    expect(result.display).toBe("standalone");
    expect(result.background_color).toBe("#0F172A");
    expect(result.theme_color).toBe("#4F46E5");
    expect(result.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: "/icon.svg", type: "image/svg+xml" }),
        expect.objectContaining({ src: "/apple-icon.svg", type: "image/svg+xml" }),
      ]),
    );
  });

  it("localizes the manifest for Spanish cookies", async () => {
    h.locale = "es";
    const result = await manifest();

    expect(result.name).toBe("ApexChain — Inteligencia de Operaciones de Red");
    expect(result.short_name).toBe("ApexChain");
    expect(result.lang).toBe("es-ES");
  });

  it("localizes the manifest for Portuguese cookies", async () => {
    h.locale = "pt";
    const result = await manifest();

    expect(result.name).toBe("ApexChain — Inteligência de Operações de Rede");
    expect(result.short_name).toBe("ApexChain");
    expect(result.lang).toBe("pt-BR");
  });

  it("falls back to English for an unsupported locale cookie", async () => {
    h.locale = "fr";
    const result = await manifest();

    expect(result.lang).toBe("en-US");
  });
});
