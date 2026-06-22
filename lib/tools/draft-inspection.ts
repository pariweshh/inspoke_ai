import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import { draftInput, type DraftOutput } from '@/lib/schemas/draft'
import { resolveUnit, resolveUnitById } from '@/lib/units/resolve'
import { deriveProposedWorkOrders } from '@/lib/tools/derive-work-orders'

/**
 * draft_inspection handler — READ-ONLY. Performs ZERO writes (no domain rows,
 * no audit row). Resolves the unit within the caller's org and derives proposed
 * work orders for needs_work_order findings. Returns everything for read-back.
 *
 * Resolution is deterministic when the trusted UI sends a selected_unit_id
 * (exact id, RLS-scoped); otherwise it fuzzy-matches the spoken unit_reference.
 * An ambiguous/unknown unit yields needs_clarification — never a guess.
 */
export async function draftInspection(
  supabase: SupabaseClient<Database>,
  rawInput: unknown,
): Promise<DraftOutput> {
  const input = draftInput.parse(rawInput)

  // The schema's refine guarantees exactly one identifier is present.
  const resolution = input.selected_unit_id
    ? await resolveUnitById(supabase, input.selected_unit_id)
    : await resolveUnit(supabase, input.unit_reference as string)

  const base = {
    findings: input.findings,
    spoken_summary: input.spoken_summary,
    client_idempotency_key: input.client_idempotency_key,
  }

  if (resolution.status === 'needs_clarification') {
    return {
      status: 'needs_clarification',
      candidates: resolution.candidates,
      proposed_work_orders: [],
      ...base,
    }
  }

  return {
    status: 'ok',
    resolved_unit: resolution.resolved,
    proposed_work_orders: deriveProposedWorkOrders(input.findings),
    ...base,
  }
}
