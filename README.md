# Inspoke — voice-first property & facilities inspections

A multi-tenant, voice-first AI copilot for field inspections. An inspector speaks a unit
inspection; it becomes draft findings + proposed work orders; the inspector confirms; it commits.
**Nothing commits without an explicit confirmation.**

## Stack

- **Next.js 16** (App Router, Turbopack), **React 19**, **TypeScript**, **Tailwind v4**
- **Supabase** Postgres + Auth via `@supabase/ssr`; Row-Level Security enabled **and forced**
- **Vapi Web SDK** for the in-browser voice loop (BYOK providers); **Zod** validates every tool I/O

## Architecture

The hero loop (two tools; the model proposes, the server decides):

```
speak → Vapi/STT → draft_inspection (READ-ONLY) → on-screen + voice read-back
      → explicit Confirm → commit_inspection (idempotent) → result
```

- **`draft_inspection`** (`POST /api/tools/draft`) — read-only, zero writes. Resolves the spoken unit
  within the caller's org; ambiguous/unknown → `needs_clarification` (asks, never guesses); derives
  proposed work orders.
- **`commit_inspection`** (`POST /api/tools/commit`) — state-changing, **button-only** (the LLM has no
  commit tool; a spoken "confirm" is matched client-side and fires the same handler). Re-validates
  everything, sets org/user/ids server-side, idempotent on `inspections.idempotency_key`, writes an
  audit row.
- **Client-brokered transport:** the browser holds the Supabase session and calls our Route Handlers,
  so reads/writes run as the authenticated user and RLS is a live backstop.

Layout: `app/` (routes + API + auth), `lib/` (`schemas`, `tools`, `supabase`, `auth`, `units`,
`audit`, `ratelimit`, `vapi`), `components/`, `db/migrations/0001_init.sql` (locked schema),
`tests/`, `scripts/seed.ts`. Session refresh lives in `proxy.ts` (Next 16 renamed middleware → proxy).

## Security model

- `organization_id` is **always** derived from the server session — never from the model, transcript,
  or client input (same for user/row ids and work-order status/priority/assignee).
- **Defense in depth:** forced RLS at the DB layer **plus** app-layer org scoping. The service role is
  used only for privileged onboarding/seeding.
- Two-phase **draft → read-back → confirm → commit**; idempotent commits; parameterized queries.
- The ASR transcript is **untrusted** (prompt-injection surface): strict tool allowlist (the assistant
  gets only `draft_inspection`), Zod on every input/output, per-user/tenant rate limiting.
- `audit_log` is append-only and written **server-side only**. Never log secrets or PII.
- Data boundaries: condition findings + maintenance work orders only — no SSN/financial/lease data,
  no tenant/leasing/housing decisions (fair-housing safety).

## Local setup

Prerequisites: **Node 24+**, **Docker** (for local Supabase), **Supabase CLI**.

```bash
npm install
supabase start                 # starts local Postgres/Auth and applies db/migrations/0001_init.sql
cp .env.example .env.local      # then fill Supabase values from `supabase status`
npm run seed                    # demo org/user/property/units
npm run dev                     # http://localhost:3000
```

Sign in with the seeded account: **inspector@demo.test / Password123!**
Seeded units: `4B`, `5A`, `12C` at "Riverside Apartments" (22 Riverside, Sydney).

## Register a test account

Self-serve signup provisions an organization and an **owner** profile automatically — no seeding required:

1. `npm run dev`, open the landing page, and click **Get started** (or go to `/register`).
2. Enter any email and a password (8+ characters), then submit.
3. You're signed in with a fresh organization and dropped at `/inspect`, ready to run an inspection.

Onboarding is idempotent and self-healing: a signed-in user who somehow has no profile is onboarded on
their next request (the session-init safety net in `lib/auth/session.ts`). `organization_id` and `role`
are always assigned server-side, and the service role is used only for this onboarding write.

Regenerate DB types after any schema change: `supabase gen types typescript --local > types/database.types.ts`.

## Voice (optional)

Manual structured entry drives the identical draft → confirm → commit loop with no external keys.
To enable voice: create a Vapi assistant configured with the **`draft_inspection`** client-side tool
(system prompt + JSON schema in `lib/vapi/config.ts`) and your BYOK STT/LLM/TTS providers, then set
`NEXT_PUBLIC_VAPI_PUBLIC_KEY` and `VAPI_ASSISTANT_ID`. The client-side tool-call message shape should
be verified against current Vapi docs before relying on the live voice path.

## Testing

```bash
npm test          # Vitest integration suite against local Supabase
```

- **RLS tenant isolation** — Tenant A (authenticated, bypassing app-layer scoping) cannot read or
  write Tenant B's properties/units/inspections/work orders.
- **commit idempotency** — a second commit with the same key creates no duplicate inspection or work
  orders; committed work orders are `open` / unassigned; cancel writes a `rejected` audit row only.
- **draft read-only** — zero writes; ambiguous unit → `needs_clarification`.

## Scope (v1)

**Built:** scaffold, the locked schema, auth + tenant isolation, the single hero loop, the SEO landing
route (`/voice-property-inspections`), and the security baseline.

**Not built (out of scope):** photo/video, dispatch/assignment, tenant comms, scheduling, PDF reports,
offline mode, PMS integrations, native app, billing, admin/property-management UIs, pgvector/RAG.
