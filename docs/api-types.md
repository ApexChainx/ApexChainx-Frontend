# API Type Synchronization Strategy

## Problem

Frontend types in `src/types/` and backend response shapes in `apexchainx-backend` evolve independently. Without a sync strategy, type drift causes silent runtime failures in service modules and view components.

## Strategy

### Source of truth

The backend (`apexchainx-backend`) owns the canonical API contract. The frontend mirrors it in `src/types/`.

### OpenAPI codegen (preferred)

When the backend exposes an OpenAPI spec (`/openapi.json`), types are generated automatically:

```bash
npm run codegen
```

This produces `src/types/api.generated.ts` with strict TypeScript types for all API schemas, paths, and operations.

#### Setup

1. Add `openapi-typescript` as a devDependency (already done).
2. Start the backend locally so its spec is available at
   `http://localhost:8000/openapi.json`, or point at any deployed spec URL.
3. Run the codegen script from the repository root:

   ```bash
   # Uses http://localhost:8000/openapi.json by default
   npm run codegen

   # Or override the spec location
   OPENAPI_SPEC_URL=https://staging.example.com/openapi.json npm run codegen
   ```

   The script runs `openapi-typescript <spec> -o src/types/api.generated.ts`.

#### When to regenerate

Regenerate `src/types/api.generated.ts` whenever the backend contract changes:

- A backend PR adds, renames, or removes a request or response field.
- A new endpoint is added or its path/parameters change.
- A frontend service module starts using a schema that is missing from the
  generated types.
- Before opening a frontend PR that changes `src/services/` and relies on a
  recently merged backend change.

Commit the regenerated `src/types/api.generated.ts` in the same PR as the
frontend change that depends on it. Do not edit the generated file by hand —
rerun the command instead.

CI does not currently run a dedicated codegen-drift check (the workflows under
`.github/workflows/` cover a11y contrast, bundle budget, and e2e), so keeping
the generated file in sync is a reviewer checklist item.

#### Keeping generated types in sync

1. Pull the latest backend spec and run `npm run codegen`.
2. Review the diff in `src/types/api.generated.ts` for unexpected breaking
   changes.
3. Re-export the generated types from the relevant `src/types/*.ts` file only
   where the manual wrapper is still needed.
4. Confirm services use the typed `api.get<T>` generics rather than casts.

#### Re-exporting generated types

Existing manual types in `src/types/*.ts` should re-export from the generated module where applicable:

```typescript
// src/types/outages.ts
export type { components } from "./api.generated";
export type Outage = components["schemas"]["Outage"];
```

### Manual sync (fallback)

Until the backend exposes an OpenAPI spec, the process is:

1. **On every backend change** that touches a response shape, the backend PR must update `src/types/` in this repo (or open a linked FE issue).
2. **High-risk models** (listed below) are reviewed on every PR that touches `src/services/` or `src/types/`.
3. **Type assertions are banned** — no `as SomeType` casts on raw API responses. Use typed generics (`api.get<T>`) so TypeScript catches shape mismatches at compile time.

### High-risk shared models

| Type | File | Backend endpoint |
|------|------|-----------------|
| `Payment` | `src/types/payment.ts` | `GET /payments/:id` |
| `Outage` | `src/types/outages.ts` | `GET /outages/:id` |
| `SLAResult` | `src/types/outages.ts` | embedded in outage resolve response |
| `OutageResolutionPayment` | `src/types/outages.ts` | `POST /outages/:id/resolve` |

### Checklist for service changes

- [ ] Did you rerun `npm run codegen` if the backend spec changed, and commit
      the updated `src/types/api.generated.ts`?
- [ ] Does the response shape match the current backend?
- [ ] Are optional fields (`?`) correctly marked?
- [ ] Are new fields added to the type before using them in components?
- [ ] Are manual types avoided in favour of generated or shared types where
      possible?
