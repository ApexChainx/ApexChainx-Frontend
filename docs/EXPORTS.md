# CSV and JSON Export Schemas

This page lists the columns and formats of the data exports in the ApexChain
frontend. Use it when you change an exporter, write a script that reads an
export, or test a release.

The frontend only downloads the file. The backend writes the rows. The column
names below come from the frontend types in `src/types/outages.ts` and
`src/types/payment.ts`, and the query parameters come from the frontend export
services. The CSV conventions are the rules that exporters must follow.

If the backend changes a column or a format, update this page in the same pull
request. To confirm a change, run the [manual verification steps](#manual-verification-steps).

## Endpoints

| Export | Method and path | Frontend caller |
| --- | --- | --- |
| Outages | `GET /outages/export` | `exportOutages()` in `src/services/exportService.ts` |
| Payments | `GET /payments/export` | `exportPayments()` in `src/services/paymentService.ts` |

All requests need the bearer token in the `Authorization` header, like the
other API calls. The response is a binary blob, not JSON.

## Outage export

UI: the **Export** dropdown on the outages page
(`src/components/outages/ExportDropdown.tsx`).

### Query parameters

Only values that are not `undefined` or `""` are sent.

| Parameter | Type | Meaning |
| --- | --- | --- |
| `format` | `csv` or `json` | File format. Defaults to `csv` in the UI. |
| `status` | string | Filter by outage status, for example `open` or `resolved`. |
| `severity` | string | Filter by severity: `critical`, `high`, `medium`, `low`. |
| `start_date` | string | First day of the range, `YYYY-MM-DD`. |
| `end_date` | string | Last day of the range, `YYYY-MM-DD`. |

### Columns

Each row is one outage. Order is not guaranteed. Use `id` to sort a script.

| Column | Type | Format | Example |
| --- | --- | --- | --- |
| `id` | string | Outage ID | `OUT-1042` |
| `site_name` | string | Free text | `Lagos Core` |
| `site_id` | string | Empty when not set | `SITE-7` |
| `severity` | string | `critical`, `high`, `medium`, `low` | `high` |
| `status` | string | `open` or `resolved` | `open` |
| `detected_at` | timestamp | ISO 8601, UTC | `2026-12-18T08:15:00Z` |
| `resolved_at` | timestamp | ISO 8601, UTC. Empty when open. | `2026-12-18T10:02:00Z` |
| `description` | string | Free text. Can contain commas and new lines. | `Fibre cut on the main ring` |
| `affected_services` | string list | Services joined with `;` | `voice;data` |
| `affected_subscribers` | integer | Empty when not set | `1200` |
| `assigned_to` | string | User ID. Empty when not assigned. | `user_88` |
| `created_by` | string | User ID | `user_12` |
| `root_cause` | string | Free text. Empty until resolved. | `Backhoe damage` |
| `resolution_notes` | string | Free text. Empty until resolved. | `Ring repaired and tested` |
| `location` | string | `latitude,longitude`, 6 decimal places. Empty when not set. | `6.524379,3.379206` |
| `sla_status` | string | `met` or `violated`. Empty when no SLA result. | `met` |
| `sla_mttr_minutes` | number | Minutes, integer | `107` |
| `sla_threshold_minutes` | number | Minutes, integer | `120` |
| `sla_amount` | decimal | Asset units, up to 7 decimal places | `750.0000000` |
| `sla_payment_type` | string | `reward` or `penalty` | `reward` |
| `sla_rating` | string | `exceptional`, `excellent`, `good`, `poor` | `good` |

### JSON export

The JSON export has the same data. Each row is one object with the keys from
the table above. Nested frontend objects (`location`, `sla_status`) become the
flat keys shown here, not nested objects. The file is indented with 2 spaces.

### File name

The frontend uses the server `Content-Disposition` file name when the server
sends one. Otherwise it uses
`outages_export_YYYY-MM-DD.csv` (or `.json`).

## Payment export

UI: the **Export** button on the payments page
(`src/components/payments/payments-view.tsx`).

This export is CSV only.

### Query parameters

| Parameter | Type | Meaning |
| --- | --- | --- |
| `status` | string | Filter by payment status, for example `pending` or `confirmed`. |
| `type` | string | `reward` or `penalty`. |
| `date_from` | string | First day of the range, `YYYY-MM-DD`. |
| `date_to` | string | Last day of the range, `YYYY-MM-DD`. |

Paging is not sent. A payment export contains all rows that match the filters.

### Columns

| Column | Type | Format | Example |
| --- | --- | --- | --- |
| `id` | string | Payment ID | `PAY-5501` |
| `outage_id` | string | Outage ID | `OUT-1042` |
| `type` | string | `reward` or `penalty` | `penalty` |
| `amount` | decimal | Asset units, up to 7 decimal places | `250.0000000` |
| `asset_code` | string | Stellar asset code | `USDC` |
| `transaction_hash` | string | Stellar transaction hash. Empty until sent. | `a1b2c3...` |
| `from_address` | string | Stellar public key | `GOPER...` |
| `to_address` | string | Stellar public key | `GPOOL...` |
| `status` | string | Backend status value | `confirmed` |
| `created_at` | timestamp | ISO 8601, UTC | `2026-12-18T10:05:00Z` |
| `confirmed_at` | timestamp | ISO 8601, UTC. Empty while pending. | `2026-12-18T10:05:31Z` |
| `sla_result_id` | integer | Empty when not set | `77` |

### File name

The frontend always names this file `payments-YYYY-MM-DD.csv`. It ignores
`Content-Disposition`.

## CSV conventions

These rules apply to both exports:

- Encoding is UTF-8 without a byte order mark.
- The first line is the header row. Column names are lowercase with `_`.
- The separator is a comma.
- A value with a comma, a double quote or a new line is inside double quotes.
  A double quote inside a value is written as `""` (RFC 4180).
- A missing value is an empty cell. The exports do not use `null` or `N/A`.
- Timestamps are ISO 8601 in UTC with a `Z` suffix.
- Dates are `YYYY-MM-DD`.
- Decimal amounts use `.` as the decimal mark. They do not use a thousands
  separator and are not localized.
- Currency symbols are never in the file. Check `asset_code` instead.

## Manual verification steps

Run these steps after a deploy that changes an exporter:

1. Open the outages page and pick **Export > CSV** without filters.
2. Open the file. The first line must match the outage column names above, in
   the same order.
3. Add the `severity=critical` filter and export again. Every row must have
   `critical` in the `severity` column.
4. Export as JSON. Check that `jq '.[0] | keys' file.json` lists the same keys
   as the CSV header.
5. Open the payments page, set a status filter, and click **Export**. Check the
   payment column names and that every row has the filtered status.
6. Make a test outage with a description that contains a comma and a double
   quote. Export it. Spreadsheet software must show the full text in one cell.
