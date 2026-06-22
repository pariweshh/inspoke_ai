import { z } from 'zod'

/**
 * Unit create/edit input. Validated server-side before any write.
 * `organization_id` is NEVER in this schema — it is derived from the session.
 * On create, `property_id` is supplied by the trusted UI and re-verified
 * server-side against the caller's org (a unit can't attach to another org's
 * property). Edit changes label/floor only; a unit is never re-parented here.
 */

export const MAX_UNIT_LABEL_LEN = 60
export const MAX_FLOOR_LEN = 30

export const unitCreateInput = z.object({
  property_id: z.uuid(),
  unit_label: z.string().trim().min(1).max(MAX_UNIT_LABEL_LEN),
  floor: z.string().trim().max(MAX_FLOOR_LEN).optional(),
})
export type UnitCreateInput = z.infer<typeof unitCreateInput>

export const unitUpdateInput = z.object({
  unit_label: z.string().trim().min(1).max(MAX_UNIT_LABEL_LEN),
  floor: z.string().trim().max(MAX_FLOOR_LEN).optional(),
})
export type UnitUpdateInput = z.infer<typeof unitUpdateInput>
