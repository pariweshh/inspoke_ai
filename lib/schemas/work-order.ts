import { z } from 'zod'
import {
  workOrderPriority,
  workOrderStatus,
  MAX_TITLE_LEN,
  MAX_DESCRIPTION_LEN,
  MAX_AREA_LEN,
} from '@/lib/schemas/shared'

/**
 * Work order edit input. Validated server-side in the route handler before any
 * write. organization_id, unit, inspection, finding and assignee are NOT part of
 * this schema — only the manually editable fields. status/priority are validated
 * against the locked DB enums here, so invalid enum values are rejected (422)
 * before any update is attempted. assignee stays null (no assignment in v1).
 */
export const workOrderUpdateInput = z.object({
  title: z.string().trim().min(1).max(MAX_TITLE_LEN),
  description: z.string().trim().max(MAX_DESCRIPTION_LEN).optional(),
  location: z.string().trim().max(MAX_AREA_LEN).optional(),
  priority: workOrderPriority,
  status: workOrderStatus,
})
export type WorkOrderUpdateInput = z.infer<typeof workOrderUpdateInput>

/**
 * List filters parsed from the (untrusted) URL query. Unknown/invalid values are
 * dropped to "no filter" rather than erroring, so a hand-typed query never blanks
 * the list. The unit_id is still re-scoped by RLS on the actual query.
 */
export const workOrderFilters = z.object({
  unit_id: z.uuid().optional().catch(undefined),
  status: workOrderStatus.optional().catch(undefined),
})
export type WorkOrderFilters = z.infer<typeof workOrderFilters>
