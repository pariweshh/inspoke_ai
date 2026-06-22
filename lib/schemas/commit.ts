import { z } from 'zod'
import { findingInput, idempotencyKey, proposedWorkOrder, MAX_FINDINGS } from '@/lib/schemas/shared'

/**
 * commit_inspection — STATE-CHANGING tool. Fires only from explicit user
 * confirmation (UI Confirm button; spoken "confirm" matched client-side fires
 * the same handler). The server RE-VALIDATES every field, re-confirms the unit
 * belongs to the caller's org, and ignores any model/client-supplied org/user
 * /row ids. Idempotent on the client_idempotency_key.
 */
export const commitInput = z.object({
  action: z.enum(['confirm', 'cancel']),
  client_idempotency_key: idempotencyKey,
  resolved_unit_id: z.uuid(),
  findings: z.array(findingInput).min(1).max(MAX_FINDINGS),
  // Reuses the draft's proposed work order shape — re-validated here on commit.
  work_orders: z.array(proposedWorkOrder).max(MAX_FINDINGS),
})
export type CommitInput = z.infer<typeof commitInput>

export const commitOutput = z.object({
  status: z.enum(['committed', 'duplicate', 'cancelled']),
  inspection_id: z.uuid().optional(),
  work_order_ids: z.array(z.uuid()).optional(),
  spoken_result: z.string().optional(),
})
export type CommitOutput = z.infer<typeof commitOutput>
