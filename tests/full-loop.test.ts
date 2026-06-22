import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { adminClient, createTenant, cleanupTenant, type Tenant } from './helpers/setup-tenants'
import { createProperty } from '@/lib/properties/repository'
import { createUnit } from '@/lib/units/repository'
import { draftInspection } from '@/lib/tools/draft-inspection'
import { commitInspection } from '@/lib/tools/commit-inspection'

/**
 * End-to-end proof of the slice's goal on each tenant's AUTHENTICATED client
 * (RLS-backed, exactly as the route handlers run): a user creates a property and
 * a unit in their own org, then runs a full inspection against it via the
 * deterministic picker (selected_unit_id) — draft -> confirm -> commit — which
 * creates the inspection, its work orders, and a confirmed audit row.
 */
describe('full loop: create property + unit, then run an inspection', () => {
  const admin = adminClient()
  let a: Tenant

  beforeAll(async () => {
    a = await createTenant(admin, {
      orgName: 'Loop Co',
      propertyName: 'Seed Property',
      city: 'Sydney',
      unitLabel: 'SEED',
    })
  })

  afterAll(async () => {
    await cleanupTenant(admin, a)
  })

  it('creates a property + unit and commits an inspection against the picked unit', async () => {
    // 1) Create a property and a unit in the caller's own org (RLS-scoped).
    const property = await createProperty(a.client, a.orgId, { name: 'Loop Property', city: 'Sydney' })
    const unit = await createUnit(a.client, a.orgId, { property_id: property.id, unit_label: 'L1', floor: '1' })
    expect(unit.organization_id).toBe(a.orgId)
    expect(unit.property_id).toBe(property.id)

    // 2) Draft via the trusted picker (selected_unit_id) — deterministic resolve.
    const key = `loop_${crypto.randomUUID()}`
    const draft = await draftInspection(a.client, {
      selected_unit_id: unit.id,
      findings: [
        { description: 'Kitchen tap dripping', area: 'kitchen', classification: 'needs_work_order', severity: 'high' },
        { description: 'Lounge carpet stained but okay', classification: 'note_only' },
      ],
      client_idempotency_key: key,
    })
    expect(draft.status).toBe('ok')
    expect(draft.resolved_unit?.unit_id).toBe(unit.id)
    expect(draft.proposed_work_orders).toHaveLength(1)

    // 3) Confirm -> commit (state-changing). Commit re-verifies the unit's org.
    const result = await commitInspection(
      a.client,
      { orgId: a.orgId, userId: a.userId },
      {
        action: 'confirm',
        client_idempotency_key: key,
        resolved_unit_id: draft.resolved_unit!.unit_id,
        findings: draft.findings,
        work_orders: draft.proposed_work_orders,
      },
    )
    expect(result.status).toBe('committed')
    expect(result.inspection_id).toBeTruthy()
    expect(result.work_order_ids).toHaveLength(1)

    // 4) Verify the persisted rows (admin view), all org-scoped to the caller.
    const inspectionId = result.inspection_id as string
    const { data: inspection } = await admin
      .from('inspections')
      .select('unit_id, organization_id')
      .eq('id', inspectionId)
      .single()
    expect(inspection?.unit_id).toBe(unit.id)
    expect(inspection?.organization_id).toBe(a.orgId)

    const { count: woCount } = await admin
      .from('work_orders')
      .select('*', { count: 'exact', head: true })
      .eq('inspection_id', inspectionId)
    expect(woCount).toBe(1)

    const { data: audit } = await admin
      .from('audit_log')
      .select('action, confirmation_status, target_id')
      .eq('target_id', inspectionId)
    expect(
      (audit ?? []).some((r) => r.action === 'commit_inspection' && r.confirmation_status === 'confirmed'),
    ).toBe(true)
  })
})
