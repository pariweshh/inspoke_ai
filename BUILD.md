# BUILD PROMPT — copy into Claude Code

> This drives an agentic tool with real system access. Review the Scope locks and Stop
> Conditions, and confirm paths and permissions before running. It depends on ONE companion
> file: `db/migrations/0001_init.sql` (provided separately — place it in the repo first).

## Inputs (provide before you start)

This prompt depends on ONE companion file: db/migrations/0001_init.sql — the locked database schema (enums, tables, RLS policies, the private.current_org_id() resolver, triggers, idempotency constraints).

- If that file is NOT already present in the repo, STOP and request it before writing any code. Do NOT invent, infer, or "reconstruct" the schema. It is the single source of truth for the data model.

## Context (locked decisions)

Beachhead vertical: property & facilities management field ops — small-to-mid residential property managers, facilities teams, and independent inspectors operating BELOW HappyCo's ~500-unit enterprise floor.
Positioning: "The hands-free field copilot for property & facilities teams — walk the unit, talk, and your inspection turns into work orders before you reach the parking lot."

The ONE v1 voice→action hero workflow:

- Spoken trigger (example): "Inspecting unit 4B at 22 Riverside. Kitchen tap is dripping. Bedroom wall has a thirty-centimetre crack near the window. Hallway smoke alarm is missing its battery. Lounge carpet is stained but okay."
- Intent: record a unit inspection and turn the actionable findings into work orders.
- Action: parse the utterance into discrete findings; classify each as "note_only" or "needs_work_order"; for actionable ones, draft work orders (title, description, priority, location-within-unit).
- Systems touched: the app's own Postgres only — organizations, users, properties, units, inspections, findings, work_orders, audit_log. No third-party systems in v1.
- Confirmation gate: the assistant reads back the parsed findings and proposed work orders by voice + on screen. NOTHING commits until explicit confirmation. On confirm: the inspection + findings are saved and each "needs_work_order" finding becomes a work_order (status="open", assignee_id=null). Assignment/dispatch is out of scope.

Full stack (one line per layer):

- Web/SEO frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind, on Vercel.
- Field client (v1): mobile-first responsive PWA. In-browser voice capture + the realtime loop are handled by the Vapi Web SDK — do NOT hand-roll WebRTC.
- Real-time voice: Vapi (managed orchestration, BYOK) with Deepgram Nova STT and Cartesia (or ElevenLabs) TTS.
- LLM + tool-calling: a current GPT-4-class model with strong tool-calling (BYOK via Vapi). The model id and provider key come from ENV — never hardcoded.
- Backend/API: Next.js Route Handlers + server actions = the tool endpoints (typed, server-validated). Endpoints that use the Supabase service role or Node-only SDKs run on the Node.js runtime (NOT Edge).
- Auth: Supabase Auth via the @supabase/ssr package (not the deprecated auth-helpers).
- Database: Supabase Postgres with the LOCKED schema. (pgvector and Inngest are intentionally NOT used in v1.)
- Validation: Zod schemas validate every tool input AND output; reject on failure.
- Secrets: env vars only (Infisical/Doppler in production); never committed.
- Observability: Sentry + structured logs; append-only audit_log table.

Multi-tenancy + auth model: a tenant is a property-management/facilities company. Every domain row carries organization_id. Hero-loop reads/writes run in the AUTHENTICATED USER's context so RLS is a live backstop; the service role is used ONLY for privileged onboarding (org creation). organization_id is ALWAYS derived from the server session — never from the model, the transcript, or client input. Defense-in-depth: app-layer org scoping on top of RLS.

Security baseline (mandatory): least-privilege tool permissioning; server-side validation of every agent-initiated action; two-phase draft→read-back→confirm→commit for all state changes; idempotent commits (inspections.idempotency_key); parameterized queries; the model may never set organization_id, user_id, row ids, work_order status/priority/assignee in a way that bypasses server rules; treat the ASR transcript as untrusted input; basic per-user/per-tenant rate limiting on tool endpoints (a simple counter is sufficient for v1); audit_log rows are written by server-side handlers only, never the client; never log secrets or PII. Vertical-specific: tenant/resident contact details are PII (encrypt, redact from logs); SSNs, financial/bank/tax data, and lease documents are OUT of scope and must NOT be collected or stored. The assistant logs CONDITION findings and creates MAINTENANCE work orders only — never a tenant-screening, leasing, eviction, or housing decision (fair-housing safety).

Top 3 technical risks + mitigation:

1. Mis-parse / wrong or duplicate work orders → the draft→read-back→confirm→commit gate; the model's parsed fields are proposals only; server re-validates; commit is idempotent on inspections.idempotency_key (re-send = no-op).
2. Cross-tenant data leakage → RLS (enabled+forced) at the data layer PLUS app-layer org scoping; organization_id from session only; a test proving RLS itself blocks Tenant A from Tenant B's rows.
3. Prompt injection via spoken/parsed content → strict tool allowlist + Zod-validated args; authority decided server-side; output validation; rate limits.

## Hero Loop Contract (exact — implement as specified)

Two tools only. The model proposes; the server decides authority and never trusts model-supplied ids.

1. draft_inspection — READ-ONLY, performs ZERO writes.
   Input (Zod): { unit_reference: string (spoken, e.g. "unit 4B at 22 Riverside"), findings: [{ area?: string, description: string, classification: 'note_only'|'needs_work_order', severity?: 'low'|'medium'|'high' }], spoken_summary?: string, client_idempotency_key: string (stable for this dictation attempt) }.
   Server: resolve unit_reference → a unit_id WITHIN the caller's org (fuzzy match on property + unit_label). If 0 or >1 candidates, return status='needs_clarification' with the candidates — the assistant MUST ask the user to choose and MUST NOT guess. For 'needs_work_order' findings, derive proposed work orders (title, priority, location). Return everything for read-back. Write nothing.
   Output (Zod): { status: 'ok'|'needs_clarification', resolved_unit?: {...}, candidates?: [...], findings: [...], proposed_work_orders: [...], client_idempotency_key }.

2. commit_inspection — STATE-CHANGING, requires prior explicit confirmation.
   Trigger: ONLY the user's explicit confirmation — the UI "Confirm" button (authoritative) or a spoken "confirm" routed to the SAME endpoint. The model must NEVER auto-invoke this from the draft step.
   Input (Zod): { client_idempotency_key (same key from the confirmed draft), resolved_unit_id, findings: [...], work_orders: [...] }. The server RE-VALIDATES every field, re-confirms the unit belongs to the caller's org, and ignores any model-supplied org/user/row ids.
   Idempotency: insert inspection with idempotency_key = client_idempotency_key. If one already exists for this org+key, return the existing inspection + its work orders and create nothing new.
   On success: write inspection (status 'completed', inspector_id = session user) + findings; create one work_order per 'needs_work_order' finding (status 'open', assignee_id null); write an audit_log row (confirmation_status 'confirmed').
   On cancel: write NO domain rows; write an audit_log row (confirmation_status 'rejected').
   Confirmation is all-or-nothing for v1 (confirm the whole draft or cancel and re-dictate) — no partial selection.
   If parsing is low-confidence, ask a clarifying question rather than fabricating a finding.

## Database Schema (LOCKED — see ## Inputs)

Create db/migrations/0001_init.sql VERBATIM from the companion migration (do not redesign). It defines the enums (incl. finding_classification: note_only | needs_work_order), the tables above (each carrying organization_id), private.current_org_id() (SECURITY DEFINER), RLS enabled+forced with org-scoped policies, updated_at triggers, inspections.idempotency_key unique per org, and append-only audit_log. Generate /types from it (prefer `supabase gen types typescript`). Any column/table change requires a Stop-and-ask. Seed org/user/property/unit via the SQL seed template + Supabase Auth — there is NO property/unit management UI in v1.

## Skills & UI Standards

Skills-first: at the START of work in ANY area, check the skills available in this environment and load the most relevant SKILL.md before writing code. Match the skill to the task — never force an unrelated skill.

- UI / frontend: use the dedicated UI/UX design skill — the project `field-ui` skill (.claude/skills/field-ui/SKILL.md) if present, or `ui-uix-pro-max` / `frontend-design`.
- Programmatic video/motion: use `remotion` ONLY if a task genuinely needs generated video. Not expected in v1.
- Database: follow the LOCKED schema; a Supabase/Postgres skill may inform conventions but never the schema.
- Other areas (auth, voice, SEO, testing): load any relevant skill.
  UI quality bar (non-negotiable): professional, clean, modern, built for FIELD use on a phone.
- Mobile-first; large tap targets (min 44px); high-contrast, sunlight-readable; type legible at arm's length.
- A coherent design system: a small spacing scale, a restrained professional palette (one primary, neutral greys, semantic colors for severity/priority and confirm/cancel), one type scale, consistent radius/shadow tokens. No default-template look.
- Accessibility: WCAG 2.1 AA contrast, visible focus states, semantic HTML, labelled controls, screen-reader text for mic/voice states.
- The voice experience must clearly show: mic/recording state, a live transcript, and a dedicated read-back confirmation screen listing findings and proposed work orders (severity/priority as chips) with explicit Confirm / Cancel. Nothing commits except the explicit Confirm.
- Loading, empty, and error states are designed, not afterthoughts.

## Objective

Scaffold the foundation of this multi-tenant voice-first AI assistant and implement the ONE hero loop, end to end, with human confirmation before the action commits. WHY: prove auth, tenant isolation, the voice loop, tool-calling, and action guardrails before adding feature breadth.

## Starting State

Empty repository. The companion migration (## Inputs) is the only required input. Stack, schema, and scope are locked — do not re-litigate.

## Target State

- Repo: a single Next.js app — /app (routes incl. landing + field PWA), /app/api (Route Handlers = tool endpoints), /lib (tool registry, Vapi integration, Supabase clients, Zod schemas), /db/migrations (0001_init.sql verbatim), /types (generated from the schema).
- Tenant-scoped access enforced at the DB layer via the locked RLS policies, with app-layer scoping on top.
- An SEO-ready, server-rendered landing route (e.g. /voice-property-inspections) with valid metadata + JSON-LD (SoftwareApplication + FAQPage) targeting intent like "voice property inspection app", "hands-free rental inspection software".
- The hero loop working per the Hero Loop Contract and the UI Standards: speak → Vapi/STT → draft_inspection (no writes) → voice + on-screen read-back → explicit confirm → commit_inspection (idempotent) → voice + UI result.
- A complete .env.example listing every variable (Supabase URL/keys, Vapi keys, model id + provider key, STT/TTS keys, app config) with no real secrets.
- A README covering setup, architecture, and the security model (tenant isolation + the RLS backstop, the confirmation gate, audit logging, untrusted-input handling, PII/fair-housing boundaries).

## Scope

- Build only: project scaffold, the locked schema migration, auth + tenant isolation, the single hero loop, the SEO landing route, and the security baseline.
- Do NOT build: photo/video capture & storage; vendor/staff assignment & dispatch; tenant/resident communications; inspection scheduling/recurrence; PDF report generation/sharing; offline mode/local-queue sync; PMS integrations (AppFolio, Buildium, Yardi, Rent Manager, RealPage); native mobile app; billing/subscriptions; admin dashboards; property/unit management UI; multi-step Inngest automations; pgvector/RAG; any workflow other than inspection→work-order.
- Work only inside the project directory you create.

## Constraints

- Use exactly the locked stack and schema. Do not substitute. If a locked choice proves unworkable, STOP and ask.
- Security is mandatory: least-privilege tool permissioning, server-side validation of every agent action, human confirmation before any state change, parameterized queries, secrets only via env, tenant isolation at the data layer, server-only audit writes. organization_id comes only from the session. No SSN/financial/lease data. No housing/tenant decisions.
- Production quality: typed end to end, modular, no dead code, no duplication, explicit error handling, no placeholder logic in the hero path.
- Build only what is requested. Add no extra features, abstractions, services, or files.

## Acceptance Criteria

- [ ] App runs locally with documented setup steps.
- [ ] db/migrations/0001_init.sql matches the companion schema verbatim, applies cleanly; /types is generated from it.
- [ ] Cross-tenant isolation is enforced by RLS at the DATABASE layer: a test querying directly as Tenant A's client (bypassing app-layer scoping) cannot read or write Tenant B's properties, units, inspections, or work orders.
- [ ] Speaking the hero command runs draft → read-back/confirmation → commit → voice + UI response.
- [ ] draft_inspection performs zero writes; commit only fires from explicit confirmation; an ambiguous unit yields a clarifying question, not a guess.
- [ ] commit_inspection is idempotent: a second call with the same client_idempotency_key creates no duplicate inspection or work orders.
- [ ] Committed work orders have status="open" and assignee_id=null; the model's parsed fields are validated server-side before persistence.
- [ ] The assistant logs condition findings / creates maintenance work orders only — no SSN/financial/lease data, no tenant/housing decision.
- [ ] The UI meets the Skills & UI Standards: mobile-first, AA-accessible, a coherent design system, designed loading/empty/error states, and the read-back confirmation screen.
- [ ] The landing route renders server-side with valid metadata + JSON-LD and no console errors.
- [ ] Every agent-initiated action writes an audit_log row (who/what/when/tenant/tool/confirmation-status).
- [ ] .env.example lists every variable; no real secret is committed.
- [ ] README documents architecture, the security model, and run instructions.

## Stop Conditions — pause and ask before:

the companion migration is missing; deleting any file or running a destructive command; adding any dependency not implied by the locked stack; modifying the locked schema or any migration (show the plan first); skipping or substituting the relevant skill for an area; integrating any new external service beyond the locked stack; choosing between two valid paths affecting tenant isolation, the action model, or security; any error unresolved after 2 attempts; any work outside Scope.

## Progress

After each major step: ✅ [what was completed] — [file(s) affected]. At the end, summarize every file created/changed and the exact commands to run the slice.

## Session Strategy

New session. Read existing project files (incl. the companion migration) before writing. For each area, load the relevant SKILL.md first (the field-ui skill for all field UI; the locked schema for the database). Because this stack moves fast, verify CURRENT APIs against live docs before coding the Vapi Web SDK and @supabase/ssr auth — do not rely on training data; use a subagent for that doc research so it stays out of main context. First show the planned file structure, the Hero Loop Contract as you'll implement it, and the draft→confirm→commit sequence; get confirmation; then build.
