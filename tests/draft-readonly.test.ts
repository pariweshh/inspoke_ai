import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import {
  adminClient,
  createTenant,
  cleanupTenant,
  addPropertyWithUnit,
  countDomainRows,
  type Tenant,
} from './helpers/setup-tenants'
import { draftInspection } from '@/lib/tools/draft-inspection'

describe('draft_inspection — read-only, asks instead of guessing', () => {
  const admin = adminClient()
  let a: Tenant

  beforeAll(async () => {
    a = await createTenant(admin, {
      orgName: 'Draft Co',
      propertyName: 'Riverside Apartments',
      addressLine1: '22 Riverside',
      city: 'Sydney',
      unitLabel: '4B',
    })
  })

  afterAll(async () => {
    await cleanupTenant(admin, a)
  })

  it('resolves a clear reference and writes zero rows', async () => {
    const before = await countDomainRows(admin, a.orgId)

    const output = await draftInspection(a.client, {
      unit_reference: 'Inspecting unit 4B at 22 Riverside',
      findings: [
        { description: 'Kitchen tap is dripping', area: 'kitchen', classification: 'needs_work_order', severity: 'medium' },
        { description: 'Lounge carpet stained but okay', area: 'lounge', classification: 'note_only' },
      ],
      client_idempotency_key: `draft_${crypto.randomUUID()}`,
    })

    expect(output.status).toBe('ok')
    expect(output.resolved_unit?.unit_id).toBe(a.unitId)
    expect(output.proposed_work_orders).toHaveLength(1)
    expect(output.proposed_work_orders[0]?.priority).toBe('medium')

    const after = await countDomainRows(admin, a.orgId)
    expect(after).toEqual(before) // zero writes — including no audit row
  })

  it('returns needs_clarification (never a guess) when the unit is ambiguous', async () => {
    // Add a second "4B" under a different property to force ambiguity.
    await addPropertyWithUnit(admin, a, 'Riverside Towers', '4B')

    const output = await draftInspection(a.client, {
      unit_reference: 'unit 4B',
      findings: [{ description: 'Smoke alarm missing battery', classification: 'needs_work_order', severity: 'high' }],
      client_idempotency_key: `draft_${crypto.randomUUID()}`,
    })

    expect(output.status).toBe('needs_clarification')
    expect((output.candidates ?? []).length).toBeGreaterThan(1)
  })

  it('rejects invalid model input (server-side validation) and writes nothing', async () => {
    const before = await countDomainRows(admin, a.orgId)
    await expect(
      draftInspection(a.client, {
        unit_reference: 'unit 4B',
        // classification is not a valid enum value — Zod must reject it.
        findings: [{ description: 'tampered', classification: 'not_a_real_enum', severity: 'medium' }],
        client_idempotency_key: `draft_${crypto.randomUUID()}`,
      }),
    ).rejects.toThrow()
    const after = await countDomainRows(admin, a.orgId)
    expect(after).toEqual(before)
  })
})
