import type { SeverityLevel, WorkOrderPriority } from '@/lib/schemas/shared'

/**
 * Deterministic, server-side mapping from a finding's severity to a work-order
 * priority. The model never sets priority directly — the server derives it here.
 *
 * v1 policy: 'urgent' is reserved and never auto-derived. An unspecified
 * severity defaults to 'medium' so an actionable finding is never silently
 * dropped to the lowest priority.
 */
export function severityToPriority(severity: SeverityLevel | undefined): WorkOrderPriority {
  switch (severity) {
    case 'high':
      return 'high'
    case 'medium':
      return 'medium'
    case 'low':
      return 'low'
    default:
      return 'medium'
  }
}
