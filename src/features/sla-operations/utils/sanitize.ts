/** ApexChain Network Operations Intelligence Platform */
/**
 * Input sanitization for operator-supplied rich and plain text fields
 * (Issue #1163).
 *
 * React escapes text nodes, but free-text fields can still carry markup,
 * control characters and inconsistent whitespace that leak into exports,
 * logs or rich previews. These helpers provide one deterministic
 * normalisation path for plain text and allow-listed rich text without
 * requiring a DOM.
 */

export interface TextSanitizeOptions {
  /** Strip HTML tags from the value. Defaults to `true`. */
  stripHtml?: boolean | undefined;
  /** Preserve line breaks and collapse whitespace within each line. Defaults to `false`. */
  preserveLineBreaks?: boolean | undefined;
  /** Truncate the sanitized value to at most this many characters. */
  maxLength?: number | undefined;
}

const ZERO_WIDTH_PATTERN = /[\u200B-\u200D\u2060\uFEFF]/g;
const CONTROL_CHAR_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const DANGEROUS_BLOCK_PATTERN =
  /<(script|style|iframe|object|embed|svg|math|template|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const HTML_TAG_PATTERN = /<\/?[a-zA-Z][^>]*>/g;

const ALLOWED_RICH_TAGS = new Set([
  "a",
  "b",
  "blockquote",
  "br",
  "code",
  "em",
  "i",
  "li",
  "ol",
  "p",
  "pre",
  "strong",
  "u",
  "ul",
]);
const VOID_RICH_TAGS = new Set(["br"]);
const ALLOWED_ATTRIBUTES: Record<string, readonly string[]> = {
  a: ["href", "title"],
};

const ESCAPE_HTML_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function normalizeRawText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(ZERO_WIDTH_PATTERN, "")
    .replace(CONTROL_CHAR_PATTERN, "");
}

function stripDangerousBlocks(value: string): string {
  let current = value;
  for (let pass = 0; pass < 5; pass += 1) {
    const next = current.replace(DANGEROUS_BLOCK_PATTERN, " ");
    if (next === current) break;
    current = next;
  }
  return current;
}

function truncate(value: string, maxLength: number | undefined): string {
  if (
    maxLength === undefined ||
    !Number.isFinite(maxLength) ||
    maxLength < 0 ||
    value.length <= maxLength
  ) {
    return value;
  }
  return Array.from(value).slice(0, maxLength).join("").trimEnd();
}

/**
 * Escape a value for safe insertion into HTML text or a quoted attribute.
 */
export function escapeHtml(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[&<>"']/g, (char) => ESCAPE_HTML_MAP[char] ?? char);
}

/**
 * Sanitize a plain-text field. Removes control characters, strips dangerous
 * HTML blocks and tags, and normalizes whitespace (or line breaks when
 * `preserveLineBreaks` is set).
 */
export function sanitizeText(
  value: unknown,
  options: TextSanitizeOptions = {},
): string {
  if (typeof value !== "string") return "";

  const {
    stripHtml = true,
    preserveLineBreaks = false,
    maxLength,
  } = options;

  let text = normalizeRawText(value);

  if (stripHtml) {
    text = stripDangerousBlocks(text);
    text = text.replace(HTML_TAG_PATTERN, " ");
  }

  if (preserveLineBreaks) {
    text = text
      .split("\n")
      .map((line) => line.replace(/[^\S\n]+/g, " ").trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  } else {
    text = text.replace(/\s+/g, " ").trim();
  }

  return truncate(text, maxLength);
}

function safeFromCodePoint(codePoint: number): string {
  try {
    return String.fromCodePoint(codePoint);
  } catch {
    return "";
  }
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      safeFromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      safeFromCodePoint(Number.parseInt(dec, 10)),
    )
    .replace(/&colon;/gi, ":")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function sanitizeHref(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const normalized = decodeEntities(trimmed)
    .replace(/[\u0000-\u001F\u007F\s]+/g, "")
    .toLowerCase();

  const isAllowed =
    normalized.startsWith("https://") ||
    normalized.startsWith("http://") ||
    normalized.startsWith("mailto:") ||
    normalized.startsWith("#") ||
    (normalized.startsWith("/") && !normalized.startsWith("//"));

  return isAllowed ? trimmed : null;
}

function sanitizeAttributes(tag: string, rawAttributes: string): string {
  const allowed = ALLOWED_ATTRIBUTES[tag];
  if (!allowed || allowed.length === 0) return "";

  const attributePattern =
    /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let result = "";
  let match: RegExpExecArray | null;

  while ((match = attributePattern.exec(rawAttributes)) !== null) {
    const name = (match[1] ?? "").toLowerCase();
    if (!allowed.includes(name)) continue;

    const rawValue = match[2] ?? match[3] ?? match[4] ?? "";
    let value = rawValue;
    if (name === "href") {
      const sanitized = sanitizeHref(rawValue);
      if (sanitized === null) continue;
      value = sanitized;
    }

    result += ` ${name}="${escapeHtml(value)}"`;
  }

  return result;
}

/**
 * Sanitize a rich-text HTML string against a small allow-list of formatting
 * tags. Dangerous blocks (`script`, `style`, `iframe`, etc.) are removed with
 * their contents, event-handler attributes are dropped, URL schemes are
 * restricted to safe values, and all other text is HTML-escaped.
 */
export function sanitizeRichText(value: unknown): string {
  if (typeof value !== "string") return "";

  const withoutComments = normalizeRawText(value).replace(/<!--[\s\S]*?-->/g, "");
  const cleaned = stripDangerousBlocks(withoutComments);
  const tokenPattern =
    /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;

  let result = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenPattern.exec(cleaned)) !== null) {
    result += escapeHtml(cleaned.slice(lastIndex, match.index));
    lastIndex = match.index + match[0].length;

    const tag = (match[1] ?? "").toLowerCase();
    const rawAttributes = match[2] ?? "";
    const isClosing = match[0].startsWith("</");

    if (!ALLOWED_RICH_TAGS.has(tag)) continue;

    if (isClosing) {
      if (!VOID_RICH_TAGS.has(tag)) result += `</${tag}>`;
      continue;
    }

    const attributes = sanitizeAttributes(tag, rawAttributes);
    result += `<${tag}${attributes}>`;
  }

  result += escapeHtml(cleaned.slice(lastIndex));
  return result.trim();
}
