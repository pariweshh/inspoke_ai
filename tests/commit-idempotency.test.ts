import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { adminClient, createTenant, cleanupTenant, countDomainRows, type Tenant } from './helpers/setup-tenants'
import { commitInspection } from '@/lib/tools/commit-inspection'
import type { CommitInput } from '@/lib/schemas/commit'

describe('commit_inspection — idempotency, work-order invariants, cancel', () => {
  const admin = adminClient()
  let a: Tenant
  let b: Tenant

  beforeAll(async () => {
    a = await createTenant(admin, {
      orgName: 'Idempotency Co',
      propertyName: 'Riverside Apartments',
      city: 'Sydney',
      unitLabel: '4B',
    })
    b = await createTenant(admin, {
      orgName: 'Other Co',
      propertyName: 'Harbour Lofts',
      city: 'Sydney',
      unitLabel: '9Z',
    })
  })

  afterAll(async () => {
    await cleanupTenant(admin, a)
    await cleanupTenant(admin, b)
  })

  it('a second commit with the same key creates no duplicate rows', async () => {
    const key = `idem_${crypto.randomUUID()}`
    const input: CommitInput = {
      action: 'confirm',
      client_idempotency_key: key,
      resolved_unit_id: a.unitId,
      findings: [
        { description: 'Kitchen tap is dripping', area: 'kitchen', classification: 'needs_work_order', severity: 'medium' },
        { description: 'Lounge carpet stained but okay', area: 'lounge', classification: 'note_only' },
      ],
      work_orders: [],
    }

    const first = await commitInspection(a.client, { orgId: a.orgId, userId: a.userId }, input)
    const second = await commitInspection(a.client, { orgId: a.orgId, userId: a.userId }, input)

    expect(first.status).toBe('committed')
    expect(second.status).toBe('duplicate')
    expect(second.inspection_id).toBe(first.inspection_id)

    const inspections = await admin.from('inspections').select('id').eq('idempotency_key', key)
    expect(inspections.data ?? []).toHaveLength(1)

    const workOrders = await admin
      .from('work_orders')
      .select('id, status, assignee_id')
      .eq('inspection_id', first.inspection_id!)
    // Only the needs_work_order finding becomes a work order.
    expect(workOrders.data ?? []).toHaveLength(1)
    expect(workOrders.data?.[0]?.status).toBe('open')
    expect(workOrders.data?.[0]?.assignee_id).toBeNull()
  })

  it('cancel writes no domain rows and a rejected audit row', async () => {
    const key = `cancel_${crypto.randomUUID()}`
    const result = await commitInspection(a.client, { orgId: a.orgId, userId: a.userId }, {
      action: 'cancel',
      client_idempotency_key: key,
      resolved_unit_id: a.unitId,
      findings: [{ description: 'Smoke alarm missing battery', classification: 'needs_work_order', severity: 'high' }],
      work_orders: [],
    })

    expect(result.status).toBe('cancelled')

    const inspections = await admin.from('inspections').select('id').eq('idempotency_key', key)
    expect(inspections.data ?? []).toHaveLength(0)

    const rejected = await admin
      .from('audit_log')
      .select('id')
      .eq('organization_id', a.orgId)
      .eq('confirmation_status', 'rejected')
    expect((rejected.data ?? []).length).toBeGreaterThan(0)
  })

  it('writes a confirmed audit_log row (who/what/tenant/tool/status) on commit', async () => {
    const key = `audit_${crypto.randomUUID()}`
    const result = await commitInspection(a.client, { orgId: a.orgId, userId: a.userId }, {
      action: 'confirm',
      client_idempotency_key: key,
      resolved_unit_id: a.unitId,
      findings: [
        { description: 'Hallway smoke alarm missing battery', area: 'hallway', classification: 'needs_work_order', severity: 'high' },
      ],
      work_orders: [],
    })
    expect(result.status).toBe('committed')

    const { data: audit } = await admin
      .from('audit_log')
      .select('action, tool_name, actor_id, target_table, target_id, confirmation_status')
      .eq('target_id', result.inspection_id!)
      .single()
    expect(audit?.confirmation_status).toBe('confirmed')
    expect(audit?.action).toBe('commit_inspection')
    expect(audit?.tool_name).toBe('commit_inspection')
    expect(audit?.actor_id).toBe(a.userId)
    expect(audit?.target_table).toBe('inspections')
  })

  it('rejects a resolved_unit_id from another organization and writes nothing', async () => {
    const before = await countDomainRows(admin, a.orgId)
    await expect(
      commitInspection(a.client, { orgId: a.orgId, userId: a.userId }, {
        action: 'confirm',
        client_idempotency_key: `foreign_${crypto.randomUUID()}`,
        resolved_unit_id: b.unitId,
        findings: [{ description: 'Unauthorized cross-tenant write', classification: 'needs_work_order', severity: 'low' }],
        work_orders: [],
      }),
    ).rejects.toThrow()
    const after = await countDomainRows(admin, a.orgId)
    expect(after).toEqual(before)
  })
})
