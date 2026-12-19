/** ApexChain Frontend Test Suite */
/** Issue #1163 — input sanitization for rich/text fields. */
import { describe, expect, it } from "vitest";

import {
  escapeHtml,
  sanitizeRichText,
  sanitizeText,
} from "@/features/sla-operations/utils/sanitize";

describe("sanitizeText (#1163)", () => {
  it("returns an empty string for non-string input", () => {
    expect(sanitizeText(null)).toBe("");
    expect(sanitizeText(undefined)).toBe("");
    expect(sanitizeText(42)).toBe("");
    expect(sanitizeText({ toString: () => "evil" })).toBe("");
  });

  it("normalizes inconsistent whitespace and line endings", () => {
    expect(sanitizeText("  hello   world \r\n next  ")).toBe("hello world next");
  });

  it("preserves line breaks when requested", () => {
    expect(
      sanitizeText("  line  one \n\n\n line two  ", { preserveLineBreaks: true }),
    ).toBe("line one\n\nline two");
  });

  it("removes control and zero-width characters", () => {
    expect(sanitizeText("a\u0000b\u200Bc\uFEFFd\u0007e")).toBe("abcde");
  });

  it("removes dangerous HTML blocks and strips tags", () => {
    expect(sanitizeText('Hello <script>alert("xss")</script>world')).toBe("Hello world");
    expect(sanitizeText("<style>body{display:none}</style>Visible")).toBe("Visible");
    expect(sanitizeText("Hi <img src=x onerror=alert(1)>there")).toBe("Hi there");
    expect(sanitizeText("<b>Bold</b> text")).toBe("Bold text");
  });

  it("can keep markup when HTML stripping is disabled", () => {
    expect(sanitizeText("<b>Bold</b>", { stripHtml: false })).toBe("<b>Bold</b>");
  });

  it("truncates to maxLength without splitting surrogate pairs", () => {
    expect(sanitizeText("abcdefgh", { maxLength: 5 })).toBe("abcde");
    expect(sanitizeText("😀😀😀", { maxLength: 2 })).toBe("😀😀");
    expect(sanitizeText("abc", { maxLength: -1 })).toBe("abc");
  });
});

describe("sanitizeRichText (#1163)", () => {
  it("allows safe formatting tags", () => {
    expect(
      sanitizeRichText("<p>Hello <strong>world</strong> and <em>friends</em></p>"),
    ).toBe("<p>Hello <strong>world</strong> and <em>friends</em></p>");
  });

  it("removes dangerous blocks, comments and disallowed tags", () => {
    expect(
      sanitizeRichText(
        '<p>Safe</p><script>alert("xss")</script><!-- hidden --><iframe src="x"></iframe>',
      ),
    ).toBe("<p>Safe</p>");
  });

  it("drops event handlers and unsafe URLs", () => {
    expect(
      sanitizeRichText(
        '<a href="javascript:alert(1)" onclick="alert(2)">click</a>',
      ),
    ).toBe("<a>click</a>");
    expect(
      sanitizeRichText('<a href="  jav&#x61;script:alert(1)">click</a>'),
    ).toBe("<a>click</a>");
    expect(sanitizeRichText('<a href="data:text/html,boom">click</a>')).toBe(
      "<a>click</a>",
    );
    expect(sanitizeRichText('<a href="//evil.example">click</a>')).toBe(
      "<a>click</a>",
    );
  });

  it("keeps allowed link protocols and escapes attribute values", () => {
    expect(
      sanitizeRichText('<a href="https://example.com/path" title="Docs">read</a>'),
    ).toBe('<a href="https://example.com/path" title="Docs">read</a>');
    expect(sanitizeRichText('<a href="mailto:security@example.com">mail</a>')).toBe(
      '<a href="mailto:security@example.com">mail</a>',
    );
    expect(sanitizeRichText('<a href="/outages/1">outage</a>')).toBe(
      '<a href="/outages/1">outage</a>',
    );
    expect(sanitizeRichText('<a href="#details">details</a>')).toBe(
      '<a href="#details">details</a>',
    );
  });

  it("escapes raw text so stray markup cannot execute", () => {
    expect(sanitizeRichText("<p>1 < 2 & 3 > 2</p>")).toBe(
      "<p>1 &lt; 2 &amp; 3 &gt; 2</p>",
    );
    expect(sanitizeRichText('<img src=x onerror="alert(1)">')).toBe("");
  });

  it("returns an empty string for non-string input", () => {
    expect(sanitizeRichText(null)).toBe("");
    expect(sanitizeRichText(123)).toBe("");
  });
});

describe("escapeHtml (#1163)", () => {
  it("escapes HTML-significant characters", () => {
    expect(escapeHtml("<script>\"x\" & 'y'</script>")).toBe(
      "&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;",
    );
  });

  it("returns an empty string for non-string input", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(123)).toBe("");
  });
});
