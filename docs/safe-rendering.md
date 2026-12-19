# Safe HTML Rendering and DOMPurify Guidance

ApexChain renders outage descriptions, webhook payloads, notes, and other
operator-supplied text. Treat every one of those strings as untrusted HTML:
React escapes text by default, but any API that injects raw markup bypasses
that protection.

## Default rule: render as text

Prefer normal React text nodes:

```tsx
<p>{outage.description}</p>
```

Do not use `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`,
`insertAdjacentHTML`, or `document.write` with API, user, or webhook content.

## When HTML must be rendered

If a feature genuinely needs formatted HTML (for example rich-text outage
notes), sanitize it immediately before rendering with DOMPurify and allow only
the tags and attributes the feature needs.

This repository does not currently bundle DOMPurify. Adding it is a dependency
change that requires normal review and lockfile updates; do not add it silently
as part of an unrelated fix. The dependency-free examples below use the API
shape of `dompurify` (or `isomorphic-dompurify` when the same sanitization must
also run during SSR).

```tsx
import DOMPurify from "dompurify";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "em",
  "ul",
  "ol",
  "li",
  "code",
  "pre",
  "a",
];

const ALLOWED_ATTR = ["href", "title", "target", "rel"];

function sanitizeRichText(html: string) {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "input"],
    FORBID_ATTR: ["style", "onerror", "onload", "onclick"],
  });

  // Force safe outbound links without allowing tabnabbing.
  return clean.replace(
    /<a\s/gi,
    '<a target="_blank" rel="noopener noreferrer nofollow" ',
  );
}

export function RichText({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(html) }} />;
}
```

Guidelines for the sanitizer configuration:

- Use an explicit allowlist (`ALLOWED_TAGS` / `ALLOWED_ATTR`) rather than
  allowing all HTML.
- Never allow `script`, `style`, `iframe`, `object`, `embed`, `form`, or event
  handler attributes (`on*`).
- Block `javascript:`, `data:`, `vbscript:`, and other unexpected URL schemes;
  keep `ALLOW_UNKNOWN_PROTOCOLS: false`.
- Add `rel="noopener noreferrer nofollow"` to links that open a new tab.
- Sanitize again on every render of dynamic content. Sanitizing once at write
  time is not enough because stored data can contain legacy or externally
  inserted markup.
- For SSR, either sanitize on the server with a DOM implementation such as
  `isomorphic-dompurify`, or keep raw HTML rendering client-only. Never rely on
  client-only sanitization for content that is persisted or shared.

## Existing `dangerouslySetInnerHTML` usage

`src/app/layout.tsx` renders JSON-LD inside a `<script type="application/ld+json">`.
That block is constructed from static structured data, not user input. If it
ever incorporates dynamic values, serialize them with `JSON.stringify` and
escape `<` as `\u003c` so a value cannot close the script element.

Before merging any change that introduces raw HTML, search for existing sinks:

```bash
grep -rn "dangerouslySetInnerHTML\|innerHTML\|outerHTML\|insertAdjacentHTML\|document.write" src
```

## Redirect and link safety

- Never build redirect targets from raw query parameters; use
  `sanitizeRedirect` from `src/lib/auth/redirect.ts`.
- Validate link `href` values before rendering. Only allow `https:`, `http:`,
  `mailto:`, or relative in-app paths and reject values beginning with
  `javascript:`, `data:`, or `//`.
- Do not inject unsanitized HTML into modal titles, toast messages, or error
  banners; keep those as plain text.

## Verification checklist

When adding or changing rich HTML rendering:

1. Render plain text containing `<img src=x onerror=alert(1)>` and confirm it is
   displayed as text, not executed.
2. Render `<script>alert(1)</script>`, `<svg onload=alert(1)>`, and
   `<a href="javascript:alert(1)">` through the sanitizer and confirm scripts,
   event attributes, and dangerous URLs are removed.
3. Confirm legitimate formatting (paragraphs, lists, links) still renders.
4. Confirm links carry `rel="noopener noreferrer nofollow"`.
