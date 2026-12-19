/** ApexChain Network Operations Intelligence Platform */
import { formatDateTime } from "@/lib/date-time";
import type { TimelineEvent } from "../types/timeline";
import { sanitizeText } from "../utils/sanitize";

export interface IncidentTimelinePanelProps {
  events: TimelineEvent[];
  isLoading?: boolean;
  error?: string | null;
}

/** Chronological (oldest first) panel of outage/SLA incident events. */
export function IncidentTimelinePanel({
  events,
  isLoading = false,
  error = null,
}: IncidentTimelinePanelProps) {
  const sorted = [...events].sort(
    (a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp),
  );

  return (
    <section aria-labelledby="incident-timeline-heading" className="rounded-lg border p-4">
      <h2 id="incident-timeline-heading" className="mb-3 text-lg font-semibold">
        Incident timeline
      </h2>
      {isLoading ? (
        <p role="status">Loading timeline...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : sorted.length === 0 ? (
        <p>No incident events recorded.</p>
      ) : (
        <ol className="space-y-3">
          {sorted.map((event) => (
            <li key={event.id} className="border-l-2 pl-3">
              <time dateTime={event.timestamp} className="text-xs opacity-70">
                {formatDateTime(event.timestamp, { fallback: event.timestamp })}
              </time>
              <p className="font-medium">
                {sanitizeText(event.title)}
                {event.label ? (
                  <span className="ml-2 rounded border px-1 text-xs">
                    {sanitizeText(event.label)}
                  </span>
                ) : null}
              </p>
              {event.description ? (
                <p className="text-sm">{sanitizeText(event.description, { preserveLineBreaks: true })}</p>
              ) : null}
              {event.actor ? (
                <p className="text-xs opacity-70">By {sanitizeText(event.actor.label)}</p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default IncidentTimelinePanel;
