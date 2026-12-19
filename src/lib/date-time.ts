/** ApexChain - safe date/time formatting utilities (Issue #1162) */

/**
 * Shared date/time formatting helpers.
 *
 * Rendering `new Date(value).toLocaleString()` directly is unsafe in two ways:
 * an invalid timestamp throws `RangeError: Invalid time value`, and the output
 * depends on the runtime locale/time zone so server and client renders can
 * disagree. These helpers validate input first, fail closed with a fallback
 * string, and use deterministic defaults (en-US, UTC) unless the caller opts
 * into another locale or time zone.
 */

export type DateInput = Date | number | string | null | undefined;

export interface DateTimeFormatOptions extends Intl.DateTimeFormatOptions {
  /** BCP 47 locale (or list of locales). Defaults to `"en-US"`. */
  locale?: string | string[] | undefined;
  /** Value returned when the input is missing, invalid, or cannot be formatted. */
  fallback?: string | undefined;
}

const DEFAULT_LOCALE = "en-US";
const DEFAULT_TIME_ZONE = "UTC";
const DEFAULT_FALLBACK = "Invalid date";

const DEFAULT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
};

const DEFAULT_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
};

const DEFAULT_DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  dateStyle: "medium",
  timeStyle: "short",
};

/**
 * Parse a date input into a valid `Date`, or return `null` for empty,
 * non-finite or unparsable values (including invalid `Date` instances).
 */
export function parseDate(value: DateInput): Date | null {
  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    date = new Date(value);
  } else if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return null;
    date = new Date(trimmed);
  } else {
    return null;
  }

  return Number.isNaN(date.getTime()) ? null : date;
}

/** Whether a value can be safely parsed into a valid `Date`. */
export function isValidDate(value: DateInput): boolean {
  return parseDate(value) !== null;
}

function format(
  value: DateInput,
  defaults: Intl.DateTimeFormatOptions,
  options: DateTimeFormatOptions,
): string {
  const {
    locale = DEFAULT_LOCALE,
    fallback = DEFAULT_FALLBACK,
    timeZone = DEFAULT_TIME_ZONE,
    ...formatOptions
  } = options;

  const date = parseDate(value);
  if (!date) return fallback;

  const resolvedFormatOptions =
    Object.keys(formatOptions).length > 0 ? formatOptions : defaults;

  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone,
      ...resolvedFormatOptions,
    }).format(date);
  } catch {
    return fallback;
  }
}

/**
 * Format a date without a time component (e.g. `Jan 15, 2026`).
 */
export function formatDate(
  value: DateInput,
  options: DateTimeFormatOptions = {},
): string {
  return format(value, DEFAULT_DATE_OPTIONS, options);
}

/**
 * Format a time without a date component (e.g. `10:00 AM`).
 */
export function formatTime(
  value: DateInput,
  options: DateTimeFormatOptions = {},
): string {
  return format(value, DEFAULT_TIME_OPTIONS, options);
}

/**
 * Format a date and time together (e.g. `Jan 15, 2026, 10:00 AM`).
 */
export function formatDateTime(
  value: DateInput,
  options: DateTimeFormatOptions = {},
): string {
  return format(value, DEFAULT_DATE_TIME_OPTIONS, options);
}
