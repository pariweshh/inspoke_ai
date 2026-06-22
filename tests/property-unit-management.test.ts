import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { adminClient, createTenant, cleanupTenant, type Tenant } from './helpers/setup-tenants'
import { createProperty, listProperties, updateProperty } from '@/lib/properties/repository'
import { createUnit, listUnits, updateUnit } from '@/lib/units/repository'
import { OrgScopeError } from '@/lib/errors'

/**
 * Property & unit management runs on each tenant's AUTHENTICATED client, so RLS
 * is the isolation boundary (mirroring the route handlers). Proves: an owner can
 * create/list/edit their own properties and units; a unit cannot be attached to
 * another org's property (server-side org-scope check); and one org can neither
 * see nor edit another org's properties or units.
 */
describe('property & unit management (org-scoped, RLS-backed)', () => {
  const admin = adminClient()
  let a: Tenant
  let b: Tenant

  beforeAll(async () => {
    a = await createTenant(admin, {
      orgName: 'Acme Property Mgmt',
      propertyName: 'Riverside Apartments',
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

  it('creates, lists, and edits a property in the caller org', async () => {
    const created = await createProperty(a.client, a.orgId, { name: 'Maple Court', city: 'Sydney' })
    expect(created.organization_id).toBe(a.orgId)

    const list = await listProperties(a.client)
    expect(list.map((p) => p.id)).toContain(created.id)

    const edited = await updateProperty(a.client, created.id, { name: 'Maple Court North' })
    expect(edited.name).toBe('Maple Court North')
  })

  it('creates and edits a unit under a property in the caller org', async () => {
    const unit = await createUnit(a.client, a.orgId, { property_id: a.propertyId, unit_label: '9Z' })
    expect(unit.organization_id).toBe(a.orgId)
    expect(unit.property_id).toBe(a.propertyId)

    const edited = await updateUnit(a.client, unit.id, { unit_label: '9Z', floor: '9' })
    expect(edited.floor).toBe('9')

    const list = await listUnits(a.client, a.propertyId)
    expect(list.map((u) => u.id)).toContain(unit.id)
  })

  it("rejects a unit create whose property_id belongs to another org (server-side)", async () => {
    await expect(
      createUnit(a.client, a.orgId, { property_id: b.propertyId, unit_label: 'X9' }),
    ).rejects.toBeInstanceOf(OrgScopeError)
  })

  it("does not let A see or edit B's properties or units", async () => {
    const aProps = await listProperties(a.client)
    expect(aProps.map((p) => p.id)).not.toContain(b.propertyId)

    // RLS scopes A's writes to A's org, so B's rows resolve to no row → throw.
    await expect(updateProperty(a.client, b.propertyId, { name: 'hijacked' })).rejects.toThrow()
    await expect(updateUnit(a.client, b.unitId, { unit_label: 'hijacked' })).rejects.toThrow()

    const unitsUnderB = await listUnits(a.client, b.propertyId)
    expect(unitsUnderB).toHaveLength(0)
  })
})
