/** ApexChain Frontend Test Suite */
import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn utility", () => {
  it("joins class names", () => {
    expect(cn("px-2", "py-1")).toBe("px-2 py-1");
  });

  it("handles conditional, object, and array inputs", () => {
    expect(cn("base", false && "hidden", ["flex", null], { active: true, off: false })).toBe(
      "base flex active",
    );
  });

  it("resolves conflicting Tailwind utilities with the last value", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm text-gray-500", "text-lg")).toBe("text-gray-500 text-lg");
  });

  it("ignores empty and falsy values", () => {
    expect(cn(undefined, null, "", false, "block")).toBe("block");
  });
});
