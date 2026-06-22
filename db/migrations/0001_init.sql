-- ============================================================================
-- 0001_init.sql — Voice-first property & facilities inspection copilot
-- Multi-tenant schema. Row-Level Security keyed on organization_id.
-- Target: Supabase Postgres (Auth provides auth.users / auth.uid()).
-- Repo location: db/migrations/0001_init.sql
-- ============================================================================

create extension if not exists "pgcrypto";        -- gen_random_uuid()
create schema if not exists private;               -- security-definer helpers live here

-- ---------- Enums ----------
create type public.user_role               as enum ('owner', 'manager', 'inspector');
create type public.inspection_type         as enum ('move_in', 'move_out', 'routine', 'turnover', 'other');
create type public.inspection_status       as enum ('in_progress', 'completed');
create type public.finding_classification  as enum ('note_only', 'needs_work_order');   -- drives the hero loop
create type public.severity_level          as enum ('low', 'medium', 'high');
create type public.work_order_priority     as enum ('low', 'medium', 'high', 'urgent');
create type public.work_order_status       as enum ('open', 'in_progress', 'on_hold', 'completed', 'cancelled');
create type public.audit_confirmation_status as enum ('drafted', 'confirmed', 'rejected', 'read_only');

-- ---------- updated_at helper ----------
create or replace function private.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

-- ---------- Tables (organization_id carried on EVERY table for fast RLS) ----------
create table public.organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.users (
  id              uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email           text not null,
  full_name       text,
  role            public.user_role not null default 'inspector',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index users_org_idx on public.users (organization_id);

create table public.properties (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name            text not null,
  address_line1   text,
  address_line2   text,
  city            text,
  state           text,
  postal_code     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index properties_org_idx on public.properties (organization_id);

create table public.units (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id     uuid not null references public.properties(id) on delete cascade,
  unit_label      text not null,                      -- e.g. "4B"
  floor           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (property_id, unit_label)
);
create index units_org_idx on public.units (organization_id);
create index units_property_idx on public.units (property_id);

create table public.inspections (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  unit_id         uuid not null references public.units(id) on delete restrict,
  inspector_id    uuid not null references public.users(id) on delete restrict,
  type            public.inspection_type not null default 'routine',
  status          public.inspection_status not null default 'completed',
  summary         text,                               -- model-generated spoken summary
  conducted_at    timestamptz not null default now(),
  idempotency_key text not null,                      -- per-submission; commit is a no-op if seen
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (organization_id, idempotency_key)
);
create index inspections_org_idx on public.inspections (organization_id);
create index inspections_unit_idx on public.inspections (unit_id);

create table public.findings (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  inspection_id   uuid not null references public.inspections(id) on delete cascade,
  area            text,                               -- e.g. "kitchen", "hallway"
  description     text not null,                      -- e.g. "tap dripping"
  classification  public.finding_classification not null,
  severity        public.severity_level,              -- null is valid for note_only
  position        integer not null default 0,         -- order within the inspection
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index findings_org_idx on public.findings (organization_id);
create index findings_inspection_idx on public.findings (inspection_id);

create table public.work_orders (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  unit_id         uuid not null references public.units(id) on delete restrict,
  inspection_id   uuid references public.inspections(id) on delete set null,
  finding_id      uuid references public.findings(id) on delete set null,
  title           text not null,
  description     text,
  location        text,                               -- where in the unit
  priority        public.work_order_priority not null default 'medium',
  status          public.work_order_status not null default 'open',
  assignee_id     uuid references public.users(id) on delete set null,   -- v1: always null
  created_by      uuid not null references public.users(id) on delete restrict,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index work_orders_org_idx on public.work_orders (organization_id);
create index work_orders_unit_idx on public.work_orders (unit_id);
create index work_orders_inspection_idx on public.work_orders (inspection_id);
create index work_orders_status_idx on public.work_orders (organization_id, status);

create table public.audit_log (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null references public.organizations(id) on delete cascade,
  actor_id            uuid references public.users(id) on delete set null,
  action              text not null,                  -- e.g. "commit_inspection"
  tool_name           text,
  target_table        text,
  target_id           uuid,
  confirmation_status public.audit_confirmation_status not null,
  metadata            jsonb not null default '{}'::jsonb,   -- NEVER store PII/secrets here
  created_at          timestamptz not null default now()
);
create index audit_log_org_idx on public.audit_log (organization_id, created_at desc);

-- ---------- updated_at triggers ----------
create trigger trg_orgs_updated  before update on public.organizations for each row execute function private.set_updated_at();
create trigger trg_users_updated before update on public.users         for each row execute function private.set_updated_at();
create trigger trg_props_updated before update on public.properties    for each row execute function private.set_updated_at();
create trigger trg_units_updated before update on public.units         for each row execute function private.set_updated_at();
create trigger trg_insp_updated  before update on public.inspections   for each row execute function private.set_updated_at();
create trigger trg_find_updated  before update on public.findings      for each row execute function private.set_updated_at();
create trigger trg_wo_updated    before update on public.work_orders   for each row execute function private.set_updated_at();

-- ---------- Tenant resolver: SECURITY DEFINER avoids RLS recursion on public.users ----------
create or replace function private.current_org_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select organization_id from public.users where id = auth.uid();
$$;
revoke all on function private.current_org_id() from public;
grant execute on function private.current_org_id() to authenticated;

-- ---------- Enable + FORCE RLS on every table ----------
alter table public.organizations enable row level security; alter table public.organizations force row level security;
alter table public.users         enable row level security; alter table public.users         force row level security;
alter table public.properties    enable row level security; alter table public.properties    force row level security;
alter table public.units         enable row level security; alter table public.units         force row level security;
alter table public.inspections   enable row level security; alter table public.inspections   force row level security;
alter table public.findings      enable row level security; alter table public.findings      force row level security;
alter table public.work_orders   enable row level security; alter table public.work_orders   force row level security;
alter table public.audit_log     enable row level security; alter table public.audit_log     force row level security;

-- ---------- Policies (every rule gated by the caller's organization) ----------
create policy org_select   on public.organizations for select to authenticated using (id = private.current_org_id());
create policy users_select on public.users         for select to authenticated using (organization_id = private.current_org_id());

create policy properties_select on public.properties for select to authenticated using (organization_id = private.current_org_id());
create policy properties_insert on public.properties for insert to authenticated with check (organization_id = private.current_org_id());
create policy properties_update on public.properties for update to authenticated using (organization_id = private.current_org_id()) with check (organization_id = private.current_org_id());

create policy units_select on public.units for select to authenticated using (organization_id = private.current_org_id());
create policy units_insert on public.units for insert to authenticated with check (organization_id = private.current_org_id());
create policy units_update on public.units for update to authenticated using (organization_id = private.current_org_id()) with check (organization_id = private.current_org_id());

create policy inspections_select on public.inspections for select to authenticated using (organization_id = private.current_org_id());
create policy inspections_insert on public.inspections for insert to authenticated with check (organization_id = private.current_org_id());
create policy inspections_update on public.inspections for update to authenticated using (organization_id = private.current_org_id()) with check (organization_id = private.current_org_id());

create policy findings_select on public.findings for select to authenticated using (organization_id = private.current_org_id());
create policy findings_insert on public.findings for insert to authenticated with check (organization_id = private.current_org_id());
create policy findings_update on public.findings for update to authenticated using (organization_id = private.current_org_id()) with check (organization_id = private.current_org_id());

create policy work_orders_select on public.work_orders for select to authenticated using (organization_id = private.current_org_id());
create policy work_orders_insert on public.work_orders for insert to authenticated with check (organization_id = private.current_org_id());
create policy work_orders_update on public.work_orders for update to authenticated using (organization_id = private.current_org_id()) with check (organization_id = private.current_org_id());

-- audit_log: readable within org, insert-only (append-only — no update/delete policies)
create policy audit_select on public.audit_log for select to authenticated using (organization_id = private.current_org_id());
create policy audit_insert on public.audit_log for insert to authenticated with check (organization_id = private.current_org_id());

-- ============================================================================
-- LOCAL SEED TEMPLATE (for the cross-tenant isolation test)
-- Create two auth users in Supabase Auth first, then insert profiles with
-- DIFFERENT organization_ids. As User A, a units query must return ONLY A's units.
-- ============================================================================
-- insert into public.organizations (id, name) values
--   ('00000000-0000-0000-0000-0000000000a1','Acme Property Mgmt'),
--   ('00000000-0000-0000-0000-0000000000b2','Borealis Facilities');
-- insert into public.users (id, organization_id, email, full_name, role) values
--   ('<AUTH_UUID_A>','00000000-0000-0000-0000-0000000000a1','a@acme.test','Ava','inspector'),
--   ('<AUTH_UUID_B>','00000000-0000-0000-0000-0000000000b2','b@borealis.test','Ben','inspector');
-- insert into public.properties (id, organization_id, name, city) values
--   ('<P_A>','00000000-0000-0000-0000-0000000000a1','Riverside Apartments','Sydney'),
--   ('<P_B>','00000000-0000-0000-0000-0000000000b2','Harbour Lofts','Sydney');
-- insert into public.units (id, organization_id, property_id, unit_label) values
--   ('<U_A>','00000000-0000-0000-0000-0000000000a1','<P_A>','4B'),
--   ('<U_B>','00000000-0000-0000-0000-0000000000b2','<P_B>','12A');
