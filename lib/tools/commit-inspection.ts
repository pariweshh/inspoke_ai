import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Json } from '@/types/database.types'
import { commitInput, type CommitOutput } from '@/lib/schemas/commit'
import { deriveProposedWorkOrders } from '@/lib/tools/derive-work-orders'
import { writeAudit } from '@/lib/audit/log'

export interface CommitContext {
  orgId: string
  userId: string
}

interface CommitRpcResult {
  status: 'committed' | 'duplicate'
  inspection_id: string
  work_order_ids: string[]
}

function spokenResult(count: number, duplicate: boolean): string {
  const noun = count === 1 ? 'work order' : 'work orders'
  return duplicate
    ? `This inspection was already saved. ${count} ${noun} on record.`
    : `Inspection saved. ${count} ${noun} created.`
}

/**
 * commit_inspection handler — STATE-CHANGING. Re-validates input (Zod) and
 * derives work orders server-side (the model never sets title/priority), then
 * delegates the write to the public.commit_inspection Postgres function via RPC.
 *
 * The RPC runs the whole commit in ONE transaction (atomic — no orphaned
 * inspection on partial failure) and enforces tenant isolation internally:
 * organization_id/inspector_id come from auth.uid() inside the function, the
 * unit is re-checked against the caller's org, and idempotency is re-checked in
 * the transaction. Called on the user-scoped client so auth.uid() resolves.
 * Fires only on explicit confirmation — the draft→read-back→confirm gate is
 * unchanged and the model has no commit tool.
 */
export async function commitInspection(
  supabase: SupabaseClient<Database>,
  ctx: CommitContext,
  rawInput: unknown,
): Promise<CommitOutput> {
  const input = commitInput.parse(rawInput)

  if (input.action === 'cancel') {
    await writeAudit(supabase, {
      orgId: ctx.orgId,
      actorId: ctx.userId,
      action: 'commit_inspection',
      toolName: 'commit_inspection',
      targetTable: 'inspections',
      confirmationStatus: 'rejected',
      metadata: { idempotency_key: input.client_idempotency_key },
    })
    return { status: 'cancelled' }
  }

  const workOrders = deriveProposedWorkOrders(input.findings)

  const { data, error } = await supabase.rpc('commit_inspection', {
    p_idempotency_key: input.client_idempotency_key,
    p_unit_id: input.resolved_unit_id,
    p_findings: input.findings as unknown as Json,
    p_work_orders: workOrders as unknown as Json,
  })

  if (error) {
    throw new Error(`Commit failed: ${error.message}`)
  }

  const result = data as unknown as CommitRpcResult
  return {
    status: result.status,
    inspection_id: result.inspection_id,
    work_order_ids: result.work_order_ids,
    spoken_result: spokenResult(result.work_order_ids.length, result.status === 'duplicate'),
  }
}
