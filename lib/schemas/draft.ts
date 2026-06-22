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
 *
 * The unit is identified one of two ways, EXACTLY one per request:
 *  - `unit_reference`: a spoken reference (the voice/model path) → fuzzy resolve.
 *  - `selected_unit_id`: a unit id from the TRUSTED UI picker → deterministic,
 *    server-verified (RLS-scoped) resolve. The model never sets this — its tool
 *    schema exposes only unit_reference — so the "model never supplies a unit_id"
 *    rule is intact.
 */
export const draftInput = z
  .object({
    unit_reference: z.string().trim().min(1).max(200).optional(),
    selected_unit_id: z.uuid().optional(),
    findings: z.array(findingInput).min(1).max(MAX_FINDINGS),
    spoken_summary: z.string().trim().max(2000).optional(),
    client_idempotency_key: idempotencyKey,
  })
  .refine((value) => Boolean(value.unit_reference) !== Boolean(value.selected_unit_id), {
    message: 'Provide exactly one of unit_reference or selected_unit_id.',
    path: ['unit_reference'],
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
