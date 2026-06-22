-- ============================================================================
-- 0002_commit_inspection_rpc.sql — atomic, tenant-safe commit for the hero loop
-- Additive only. Does NOT modify 0001 (the locked schema).
--
-- SECURITY DEFINER so the whole commit runs in one transaction (no orphaned
-- inspection on partial failure). Because DEFINER bypasses RLS, isolation is
-- enforced INSIDE the function: organization_id + inspector_id come from
-- auth.uid() (never the caller), the unit is re-checked against the caller's
-- org, and idempotency is re-checked within the transaction. Call it on the
-- user's authenticated client so auth.uid() resolves.
-- ============================================================================

create or replace function public.commit_inspection(
  p_idempotency_key text,
  p_unit_id         uuid,
  p_findings        jsonb,   -- [{ area, description, classification, severity }]
  p_work_orders     jsonb    -- server-derived [{ finding_index, title, description, location, priority }]
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org        uuid := private.current_org_id();   -- derived from auth.uid(), not the caller
  v_user       uuid := auth.uid();
  v_inspection uuid;
  v_ids        uuid[];
begin
  if v_user is null or v_org is null then
    raise exception 'unauthorized';
  end if;

  -- The unit must belong to the caller's org (rejects forged / cross-tenant ids).
  perform 1 from public.units where id = p_unit_id and organization_id = v_org;
  if not found then
    raise exception 'unit % is not in the caller''s organization', p_unit_id;
  end if;

  -- Idempotency re-checked inside the transaction; race-safe via the unique
  -- (organization_id, idempotency_key) constraint from 0001.
  insert into public.inspections (organization_id, unit_id, inspector_id, status, idempotency_key)
  values (v_org, p_unit_id, v_user, 'completed', p_idempotency_key)
  on conflict (organization_id, idempotency_key) do nothing
  returning id into v_inspection;

  if v_inspection is null then
    -- Duplicate: return the existing inspection + its work orders, create nothing.
    select id into v_inspection
    from public.inspections
    where organization_id = v_org and idempotency_key = p_idempotency_key;

    return jsonb_build_object(
      'status', 'duplicate',
      'inspection_id', v_inspection,
      'work_order_ids',
        coalesce((select jsonb_agg(id) from public.work_orders where inspection_id = v_inspection), '[]'::jsonb)
    );
  end if;

  insert into public.findings
    (organization_id, inspection_id, area, description, classification, severity, position)
  select
    v_org, v_inspection,
    nullif(f->>'area', ''),
    f->>'description',
    (f->>'classification')::public.finding_classification,
    nullif(f->>'severity', '')::public.severity_level,
    (ord - 1)
  from jsonb_array_elements(p_findings) with ordinality as t(f, ord);

  insert into public.work_orders
    (organization_id, unit_id, inspection_id, finding_id, title, description, location, priority, status, assignee_id, created_by)
  select
    v_org, p_unit_id, v_inspection,
    (select id from public.findings
       where inspection_id = v_inspection and position = (w->>'finding_index')::int),
    w->>'title',
    nullif(w->>'description', ''),
    nullif(w->>'location', ''),
    (w->>'priority')::public.work_order_priority,
    'open', null, v_user
  from jsonb_array_elements(p_work_orders) with ordinality as t(w, ord);

  select array_agg(id) into v_ids from public.work_orders where inspection_id = v_inspection;

  insert into public.audit_log
    (organization_id, actor_id, action, tool_name, target_table, target_id, confirmation_status, metadata)
  values
    (v_org, v_user, 'commit_inspection', 'commit_inspection', 'inspections', v_inspection, 'confirmed',
     jsonb_build_object(
       'findings', jsonb_array_length(p_findings),
       'work_orders', coalesce(array_length(v_ids, 1), 0)
     ));

  return jsonb_build_object(
    'status', 'committed',
    'inspection_id', v_inspection,
    'work_order_ids', to_jsonb(coalesce(v_ids, array[]::uuid[]))
  );
end;
$$;

revoke all on function public.commit_inspection(text, uuid, jsonb, jsonb) from public, anon;
grant execute on function public.commit_inspection(text, uuid, jsonb, jsonb) to authenticated;
