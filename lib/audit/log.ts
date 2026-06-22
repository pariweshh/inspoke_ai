import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

type ConfirmationStatus = Database['public']['Enums']['audit_confirmation_status']
type AuditMetadata = Database['public']['Tables']['audit_log']['Insert']['metadata']

export interface AuditEntry {
  orgId: string
  actorId: string
  action: string
  toolName?: string
  targetTable?: string
  targetId?: string
  confirmationStatus: ConfirmationStatus
  /** Operational metadata only — counts, ids. NEVER PII or secrets. */
  metadata?: Record<string, string | number | boolean | null>
}

/**
 * Append-only audit writer. Server-side only — never call from the client.
 * Writes via the user-scoped client so the org-scoped RLS insert policy applies.
 * Throws on failure (audit writes must not be silently swallowed).
 */
export async function writeAudit(
  supabase: SupabaseClient<Database>,
  entry: AuditEntry,
): Promise<void> {
  const { error } = await supabase.from('audit_log').insert({
    organization_id: entry.orgId,
    actor_id: entry.actorId,
    action: entry.action,
    tool_name: entry.toolName ?? null,
    target_table: entry.targetTable ?? null,
    target_id: entry.targetId ?? null,
    confirmation_status: entry.confirmationStatus,
    metadata: (entry.metadata ?? {}) as AuditMetadata,
  })

  if (error) {
    throw new Error(`Failed to write audit log: ${error.message}`)
  }
}
