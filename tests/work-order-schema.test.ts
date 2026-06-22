import { describe, it, expect } from 'vitest'
import { workOrderUpdateInput, workOrderFilters } from '@/lib/schemas/work-order'

/**
 * Server-side validation guards: status/priority must match the locked DB enums,
 * and untrusted filter values are dropped rather than trusted. These run without
 * a database — they prove the boundary before any write is attempted.
 */
describe('workOrderUpdateInput', () => {
  it('accepts a valid status and priority', () => {
    const result = workOrderUpdateInput.safeParse({
      title: 'Fix dripping tap',
      status: 'in_progress',
      priority: 'high',
    })
    expect(result.success).toBe(true)
  })

  it('rejects an invalid status enum value', () => {
    const result = workOrderUpdateInput.safeParse({
      title: 'Fix dripping tap',
      status: 'archived',
      priority: 'high',
    })
    expect(result.success).toBe(false)
  })

  it('rejects an invalid priority enum value', () => {
    const result = workOrderUpdateInput.safeParse({
      title: 'Fix dripping tap',
      status: 'open',
      priority: 'critical',
    })
    expect(result.success).toBe(false)
  })

  it('rejects an empty title', () => {
    const result = workOrderUpdateInput.safeParse({
      title: '   ',
      status: 'open',
      priority: 'low',
    })
    expect(result.success).toBe(false)
  })
})

describe('workOrderFilters', () => {
  it('drops an invalid status to undefined', () => {
    const result = workOrderFilters.parse({ status: 'nope' })
    expect(result.status).toBeUndefined()
  })

  it('drops a non-uuid unit_id to undefined', () => {
    const result = workOrderFilters.parse({ unit_id: 'not-a-uuid' })
    expect(result.unit_id).toBeUndefined()
  })

  it('keeps valid filters', () => {
    const unitId = crypto.randomUUID()
    const result = workOrderFilters.parse({ unit_id: unitId, status: 'open' })
    expect(result).toEqual({ unit_id: unitId, status: 'open' })
  })
})
