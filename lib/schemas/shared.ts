import { z } from 'zod'

/**
 * Shared Zod schemas + types for the hero loop, mirroring the LOCKED DB enums
 * in db/migrations/0001_init.sql. These validate transcript-derived (untrusted)
 * input as well as server-produced output. The model proposes; the server decides.
 */

// ---------- Limits (no magic numbers elsewhere) ----------
export const MAX_FINDINGS = 50
export const MAX_DESCRIPTION_LEN = 1000
export const MAX_AREA_LEN = 120
export const MAX_TITLE_LEN = 200
export const MIN_IDEMPOTENCY_KEY_LEN = 8
export const MAX_IDEMPOTENCY_KEY_LEN = 200

// ---------- Enums (mirror public.* enums) ----------
export const findingClassification = z.enum(['note_only', 'needs_work_order'])
export type FindingClassification = z.infer<typeof findingClassification>

export const severityLevel = z.enum(['low', 'medium', 'high'])
export type SeverityLevel = z.infer<typeof severityLevel>

export const workOrderPriority = z.enum(['low', 'medium', 'high', 'urgent'])
export type WorkOrderPriority = z.infer<typeof workOrderPriority>

export const workOrderStatus = z.enum(['open', 'in_progress', 'on_hold', 'completed', 'cancelled'])
export type WorkOrderStatus = z.infer<typeof workOrderStatus>

// ---------- Stable idempotency key for a single dictation attempt ----------
export const idempotencyKey = z
  .string()
  .trim()
  .min(MIN_IDEMPOTENCY_KEY_LEN)
  .max(MAX_IDEMPOTENCY_KEY_LEN)

// ---------- A single parsed finding (model proposal — untrusted) ----------
export const findingInput = z.object({
  area: z.string().trim().min(1).max(MAX_AREA_LEN).optional(),
  description: z.string().trim().min(1).max(MAX_DESCRIPTION_LEN),
  classification: findingClassification,
  severity: severityLevel.optional(),
})
export type FindingInput = z.infer<typeof findingInput>

// ---------- A proposed work order derived server-side from a finding ----------
export const proposedWorkOrder = z.object({
  // Index into the findings array this work order was derived from.
  finding_index: z.number().int().min(0),
  title: z.string().trim().min(1).max(MAX_TITLE_LEN),
  description: z.string().trim().max(MAX_DESCRIPTION_LEN).optional(),
  location: z.string().trim().max(MAX_AREA_LEN).optional(),
  priority: workOrderPriority,
})
export type ProposedWorkOrder = z.infer<typeof proposedWorkOrder>

// ---------- A unit resolved within the caller's org ----------
export const resolvedUnit = z.object({
  unit_id: z.uuid(),
  unit_label: z.string(),
  property_id: z.uuid(),
  property_name: z.string(),
})
export type ResolvedUnit = z.infer<typeof resolvedUnit>

// A clarification candidate has the same shape as a resolved unit.
export const unitCandidate = resolvedUnit
export type UnitCandidate = ResolvedUnit
