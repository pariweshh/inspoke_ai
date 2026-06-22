import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { adminClient, createTenant, cleanupTenant, countDomainRows, type Tenant } from './helpers/setup-tenants'
import { draftInspection } from '@/lib/tools/draft-inspection'

/**
 * The deterministic picker path: the trusted UI passes a selected_unit_id, which
 * draft_inspection resolves by exact id on the caller's RLS-scoped client. Proves
 * it resolves the caller's own unit, never another org's unit, stays read-only,
 * and that exactly one identifier may be supplied.
 */
describe('draft_inspection — deterministic unit picker (selected_unit_id)', () => {
  const admin = adminClient()
  let a: Tenant
  let b: Tenant

  beforeAll(async () => {
    a = await createTenant(admin, { orgName: 'Picker A', propertyName: 'Riverside', city: 'Sydney', unitLabel: '4B' })
    b = await createTenant(admin, { orgName: 'Picker B', propertyName: 'Harbour', city: 'Sydney', unitLabel: '12A' })
  })

  afterAll(async () => {
    await cleanupTenant(admin, a)
    await cleanupTenant(admin, b)
  })

  it("resolves the caller's own selected unit deterministically and writes nothing", async () => {
    const before = await countDomainRows(admin, a.orgId)
    const output = await draftInspection(a.client, {
      selected_unit_id: a.unitId,
      findings: [{ description: 'Bathroom fan noisy', classification: 'needs_work_order', severity: 'low' }],
      client_idempotency_key: `pick_${crypto.randomUUID()}`,
    })
    expect(output.status).toBe('ok')
    expect(output.resolved_unit?.unit_id).toBe(a.unitId)
    const after = await countDomainRows(admin, a.orgId)
    expect(after).toEqual(before)
  })

  it("never resolves another org's unit id (RLS-scoped) -> needs_clarification", async () => {
    const output = await draftInspection(a.client, {
      selected_unit_id: b.unitId,
      findings: [{ description: 'attempted cross-tenant draft', classification: 'note_only' }],
      client_idempotency_key: `pick_${crypto.randomUUID()}`,
    })
    expect(output.status).toBe('needs_clarification')
    expect(output.resolved_unit).toBeUndefined()
    expect(output.candidates ?? []).toHaveLength(0)
  })

  it('rejects a request supplying both unit_reference and selected_unit_id', async () => {
    await expect(
      draftInspection(a.client, {
        unit_reference: 'unit 4B',
        selected_unit_id: a.unitId,
        findings: [{ description: 'x', classification: 'note_only' }],
        client_idempotency_key: `pick_${crypto.randomUUID()}`,
      }),
    ).rejects.toThrow()
  })
})
