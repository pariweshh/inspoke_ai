import { z } from 'zod'
import {
  findingInput,
  idempotencyKey,
  proposedWorkOrder,
  resolvedUnit,
  unitCandidate,
  MAX_FINDINGS,
} from '@/lib/schemas/shared'

/**
 * draft_inspection — READ-ONLY tool. Input is the model's proposal (untrusted);
 * output is what the server returns for voice + on-screen read-back. Zero writes.
 */
export const draftInput = z.object({
  unit_reference: z.string().trim().min(1).max(200),
  findings: z.array(findingInput).min(1).max(MAX_FINDINGS),
  spoken_summary: z.string().trim().max(2000).optional(),
  client_idempotency_key: idempotencyKey,
})
export type DraftInput = z.infer<typeof draftInput>

export const draftOutput = z.object({
  status: z.enum(['ok', 'needs_clarification']),
  resolved_unit: resolvedUnit.optional(),
  candidates: z.array(unitCandidate).optional(),
  findings: z.array(findingInput),
  proposed_work_orders: z.array(proposedWorkOrder),
  spoken_summary: z.string().optional(),
  client_idempotency_key: idempotencyKey,
})
export type DraftOutput = z.infer<typeof draftOutput>
