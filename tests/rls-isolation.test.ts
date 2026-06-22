import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { adminClient, createTenant, cleanupTenant, type Tenant } from './helpers/setup-tenants'

/**
 * Proves tenant isolation is enforced by RLS at the DATABASE layer — these
 * queries run as Tenant A's authenticated client, bypassing any app-layer
 * scoping. A must never read or write Tenant B's rows.
 */
describe('RLS tenant isolation (database layer)', () => {
  const admin = adminClient()
  let a: Tenant
  let b: Tenant

  beforeAll(async () => {
    a = await createTenant(admin, {
      orgName: 'Acme Property Mgmt',
      propertyName: 'Riverside Apartments',
      addressLine1: '22 Riverside',
      city: 'Sydney',
      unitLabel: '4B',
    })
    b = await createTenant(admin, {
      orgName: 'Borealis Facilities',
      propertyName: 'Harbour Lofts',
      city: 'Sydney',
      unitLabel: '12A',
    })
  })

  afterAll(async () => {
    await cleanupTenant(admin, a)
    await cleanupTenant(admin, b)
  })

  it('A reads only its own units', async () => {
    const { data, error } = await a.client.from('units').select('id')
    expect(error).toBeNull()
    const ids = (data ?? []).map((u) => u.id)
    expect(ids).toContain(a.unitId)
    expect(ids).not.toContain(b.unitId)
  })

  it("A cannot read B's properties", async () => {
    const { data } = await a.client.from('properties').select('id').eq('id', b.propertyId)
    expect(data ?? []).toHaveLength(0)
  })

  it("A cannot insert a unit into B's org (RLS WITH CHECK blocks it)", async () => {
    const { error } = await a.client
      .from('units')
      .insert({ organization_id: b.orgId, property_id: b.propertyId, unit_label: 'X9' })
    expect(error).not.toBeNull()
  })

  it("A cannot create an inspection on B's unit", async () => {
    const { error } = await a.client.from('inspections').insert({
      organization_id: b.orgId,
      unit_id: b.unitId,
      inspector_id: a.userId,
      status: 'completed',
      idempotency_key: `x_${crypto.randomUUID()}`,
    })
    expect(error).not.toBeNull()
  })

  it("A cannot create a work order on B's unit", async () => {
    const { error } = await a.client.from('work_orders').insert({
      organization_id: b.orgId,
      unit_id: b.unitId,
      title: 'Intrusion attempt',
      created_by: a.userId,
    })
    expect(error).not.toBeNull()
  })
})
