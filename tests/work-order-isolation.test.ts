import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { adminClient, createTenant, cleanupTenant, type Tenant } from './helpers/setup-tenants'
import { updateWorkOrder } from '@/lib/work-orders/repository'
import { NotFoundError } from '@/lib/errors'

/**
 * Proves the OUTPUT side is tenant-isolated by RLS at the database layer. These
 * queries run as Tenant A's authenticated client (the same client the app uses),
 * so A must not be able to read B's inspection or work order, nor update B's
 * work order — mirroring the acceptance criteria for this slice.
 */
describe('Work order & inspection cross-org isolation (database layer)', () => {
  const admin = adminClient()
  let a: Tenant
  let b: Tenant
  let bInspectionId: string
  let bWorkOrderId: string

  beforeAll(async () => {
    a = await createTenant(admin, {
      orgName: 'Acme Property Mgmt',
      propertyName: 'Riverside Apartments',
      unitLabel: '4B',
    })
    b = await createTenant(admin, {
      orgName: 'Borealis Facilities',
      propertyName: 'Harbour Lofts',
      unitLabel: '12A',
    })

    // Seed an inspection + work order for B (admin bypasses RLS).
    const { data: inspection, error: inspError } = await admin
      .from('inspections')
      .insert({
        organization_id: b.orgId,
        unit_id: b.unitId,
        inspector_id: b.userId,
        status: 'completed',
        summary: 'B inspection',
        idempotency_key: `wo_iso_${crypto.randomUUID()}`,
      })
      .select('id')
      .single()
    if (inspError || !inspection) throw new Error(`seed inspection: ${inspError?.message}`)
    bInspectionId = inspection.id

    const { data: workOrder, error: woError } = await admin
      .from('work_orders')
      .insert({
        organization_id: b.orgId,
        unit_id: b.unitId,
        inspection_id: bInspectionId,
        title: 'B: leak under sink',
        priority: 'high',
        status: 'open',
        created_by: b.userId,
      })
      .select('id')
      .single()
    if (woError || !workOrder) throw new Error(`seed work order: ${woError?.message}`)
    bWorkOrderId = workOrder.id
  })

  afterAll(async () => {
    await cleanupTenant(admin, a)
    await cleanupTenant(admin, b)
  })

  it("A cannot read B's inspection", async () => {
    const { data } = await a.client.from('inspections').select('id').eq('id', bInspectionId)
    expect(data ?? []).toHaveLength(0)
  })

  it("A cannot read B's work order", async () => {
    const { data } = await a.client.from('work_orders').select('id').eq('id', bWorkOrderId)
    expect(data ?? []).toHaveLength(0)
  })

  it("A's work-order list never includes B's work order", async () => {
    const { data, error } = await a.client.from('work_orders').select('id')
    expect(error).toBeNull()
    const ids = (data ?? []).map((row) => row.id)
    expect(ids).not.toContain(bWorkOrderId)
  })

  it("A's status update on B's work order is rejected (affects no rows)", async () => {
    const { data } = await a.client
      .from('work_orders')
      .update({ status: 'completed' })
      .eq('id', bWorkOrderId)
      .select('id')
    expect(data ?? []).toHaveLength(0)

    // And B's work order is untouched.
    const { data: after } = await admin
      .from('work_orders')
      .select('status')
      .eq('id', bWorkOrderId)
      .single()
    expect(after?.status).toBe('open')
  })

  it('repository.updateWorkOrder throws NotFoundError for a cross-org work order', async () => {
    await expect(
      updateWorkOrder(a.client, bWorkOrderId, {
        title: 'hijack',
        status: 'cancelled',
        priority: 'low',
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
  })
})
