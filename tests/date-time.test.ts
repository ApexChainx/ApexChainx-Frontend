/** ApexChain Frontend Test Suite */
/** Issue #1162 — safe date/time formatting utilities. */
import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDateTime,
  formatTime,
  isValidDate,
  parseDate,
} from "@/lib/date-time";

const ISO = "2026-01-15T10:00:00.000Z";

describe("safe date/time utilities (#1162)", () => {
  it("parses valid strings, timestamps and Date instances", () => {
    expect(parseDate(ISO)?.toISOString()).toBe(ISO);
    expect(parseDate(Date.parse(ISO))?.toISOString()).toBe(ISO);
    expect(parseDate(new Date(ISO))?.toISOString()).toBe(ISO);
    expect(parseDate(`  ${ISO}  `)?.toISOString()).toBe(ISO);
  });

  it("rejects missing, non-finite and invalid values", () => {
    expect(parseDate(null)).toBeNull();
    expect(parseDate(undefined)).toBeNull();
    expect(parseDate("")).toBeNull();
    expect(parseDate("   ")).toBeNull();
    expect(parseDate("not-a-date")).toBeNull();
    expect(parseDate(Number.NaN)).toBeNull();
    expect(parseDate(Number.POSITIVE_INFINITY)).toBeNull();
    expect(parseDate(new Date("invalid"))).toBeNull();
  });

  it("reports validity consistently", () => {
    expect(isValidDate(ISO)).toBe(true);
    expect(isValidDate(new Date(ISO))).toBe(true);
    expect(isValidDate("not-a-date")).toBe(false);
    expect(isValidDate(null)).toBe(false);
  });

  it("formats dates deterministically in UTC", () => {
    expect(formatDate(ISO)).toBe("Jan 15, 2026");
    expect(formatDate(ISO, { timeZone: "America/New_York" })).toBe("Jan 15, 2026");
    expect(formatDate("2026-01-15T02:00:00.000Z", { timeZone: "America/New_York" })).toBe(
      "Jan 14, 2026",
    );
  });

  it("formats times and date-times deterministically", () => {
    expect(formatTime(ISO)).toBe("10:00 AM");
    expect(formatDateTime(ISO)).toBe("Jan 15, 2026, 10:00 AM");
  });

  it("supports locale and Intl option overrides", () => {
    expect(formatDate(ISO, { locale: "en-GB" })).toBe("15 Jan 2026");
    expect(
      formatDate(ISO, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
    ).toBe("01/15/2026");
  });

  it("returns a safe fallback for invalid input instead of throwing", () => {
    expect(formatDate("not-a-date")).toBe("Invalid date");
    expect(formatTime(null)).toBe("Invalid date");
    expect(formatDateTime(undefined)).toBe("Invalid date");
    expect(formatDateTime("not-a-date", { fallback: "Unknown time" })).toBe("Unknown time");
  });

  it("falls back when Intl rejects the locale or time zone", () => {
    expect(formatDate(ISO, { locale: "not a locale", fallback: "Bad locale" })).toBe(
      "Bad locale",
    );
    expect(formatDate(ISO, { timeZone: "Not/AZone", fallback: "Bad zone" })).toBe(
      "Bad zone",
    );
  });
});
