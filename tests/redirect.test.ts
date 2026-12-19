/** ApexChain Network Operations Intelligence Platform */
import { beforeEach, describe, it, expect } from "vitest";
import { isSafeRedirect, sanitizeRedirect, getSafeDefault } from "@/lib/auth/redirect";
import {
  clearRedirect,
  consumeRedirect,
  getRedirect,
  saveRedirect,
} from "@/lib/auth/redirectStorage";

describe("isSafeRedirect", () => {
  describe("rejects attack payloads", () => {
    it.each<[string, boolean]>([
      // Protocol-relative URLs
      ["//evil.example/phish", false],
      ["//evil.com", false],
      ["///evil.com", false],
      // Backslash variants that URL parsers normalize to "//"
      ["/\\evil.example", false],
      ["\\evil.example", false],
      // Scheme-based payloads
      ["javascript:alert(1)", false],
      ["data:text/html,<script>alert(1)</script>", false],
      ["vbscript:msgbox(1)", false],
      ["https://evil.example/", false],
      ["http://evil.example/phish", false],
      // Percent-encoded protocol-relative / backslash / auth-route targets
      ["/%2f%2fevil.example/phish", false],
      ["/%5cevil.example", false],
      ["/%6cogin", false],
      // Control characters (literal and percent-encoded)
      ["/%0d%0aLocation:%20//evil.example", false],
      ["/login%0d%0aLocation:%20//evil", false],
      ["/\u0000evil", false],
      // Auth-loop targets
      ["/login", false],
      ["/register", false],
      ["/login.evil.example", false],
      // Not a relative path at all
      ["", false],
      ["  /payments", false],
    ])("rejects %j", (value, expected) => {
      expect(isSafeRedirect(value)).toBe(expected);
    });
  });

  describe("accepts legitimate in-app paths", () => {
    it.each<[string, boolean]>([
      ["/dashboard", true],
      ["/payments", true],
      ["/payments?page=2", true],
      ["/outages/123", true],
      ["/outages/123?tab=history", true],
      ["/settings#security", true],
      ["/sla/config", true],
    ])("accepts %j", (value, expected) => {
      expect(isSafeRedirect(value)).toBe(expected);
    });
  });
});

describe("sanitizeRedirect", () => {
  it("falls back to the safe default for missing values", () => {
    expect(sanitizeRedirect()).toBe(getSafeDefault());
    expect(sanitizeRedirect(null)).toBe(getSafeDefault());
    expect(sanitizeRedirect(undefined)).toBe(getSafeDefault());
  });

  it("falls back to the safe default for unsafe values", () => {
    expect(sanitizeRedirect("//evil.example/phish")).toBe(getSafeDefault());
    expect(sanitizeRedirect("https://evil.example.com")).toBe(getSafeDefault());
    expect(sanitizeRedirect("/\\evil.example")).toBe(getSafeDefault());
    expect(sanitizeRedirect("javascript:alert(1)")).toBe(getSafeDefault());
    expect(sanitizeRedirect("/login")).toBe(getSafeDefault());
  });

  it("keeps safe in-app paths unchanged", () => {
    expect(sanitizeRedirect("/payments")).toBe("/payments");
    expect(sanitizeRedirect("/outages/123")).toBe("/outages/123");
    expect(sanitizeRedirect("/payments/retry-queue")).toBe(
      "/payments/retry-queue"
    );
  });

  it("never sends users to /login or /register (auth loops)", () => {
    expect(isSafeRedirect("/login")).toBe(false);
    expect(isSafeRedirect("/register")).toBe(false);
    expect(sanitizeRedirect("/login?next=/outages")).toBe("/");
  });
});

describe("redirectStorage", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("stores a safe target and consumes it exactly once", () => {
    saveRedirect("/payments?page=2");

    expect(getRedirect()).toBe("/payments?page=2");
    expect(consumeRedirect()).toBe("/payments?page=2");
    expect(getRedirect()).toBeNull();
    expect(consumeRedirect()).toBe(getSafeDefault());
  });

  it("never stores an unsafe target", () => {
    saveRedirect("https://evil.example/phish");
    expect(sessionStorage.getItem("auth_redirect")).toBe(getSafeDefault());

    clearRedirect();
    expect(getRedirect()).toBeNull();
  });

  it("sanitizes tampered storage before it can be used for navigation", () => {
    sessionStorage.setItem("auth_redirect", "//evil.example/phish");
    expect(getRedirect()).toBe(getSafeDefault());
    expect(consumeRedirect()).toBe(getSafeDefault());
  });

  it("returns the safe default when nothing was saved", () => {
    expect(consumeRedirect()).toBe(getSafeDefault());
  });
});

/**
 * Known-good routes, mirroring the Next.js app router tree in `src/app/`
 * plus the nested link used by the Navigation component.
 * If a route is renamed or removed, update it here — this table is what
 * keeps the redirect fallback honest (issue #312).
 */
const KNOWN_ROUTES = [
  "/", // dashboard (src/app/page.tsx)
  "/login",
  "/register",
  "/outages",
  "/payments",
  "/payments/retry-queue", // linked from Navigation
  "/webhooks",
  "/config",
  "/setting",
  "/bulk-import",
];

describe("auth/redirect — fallback is a real route (issue #312)", () => {
  it("default matches a known-good route in the app", () => {
    expect(KNOWN_ROUTES).toContain(getSafeDefault());
  });

  it("default agrees with Navigation: the dashboard is rendered at `/`", () => {
    expect(getSafeDefault()).toBe("/");
    expect(getSafeDefault()).not.toBe("/dashboard");
  });
});