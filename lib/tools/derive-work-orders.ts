import type { FindingInput, ProposedWorkOrder } from '@/lib/schemas/shared'
import { severityToPriority } from '@/lib/tools/severity-to-priority'

const TITLE_MAX = 80

function capitalize(value: string): string {
  return value.length ? value[0].toUpperCase() + value.slice(1) : value
}

function deriveTitle(description: string, area?: string): string {
  const base = description.trim().replace(/\s+/g, ' ')
  const short = base.length > TITLE_MAX ? `${base.slice(0, TITLE_MAX - 3)}...` : base
  return area ? `${capitalize(area)}: ${short}` : short
}

/**
 * Server-authoritative derivation of proposed work orders from findings.
 * Used by BOTH draft (for read-back) and commit (for persistence) so what the
 * user sees is exactly what is saved. The model never supplies title/priority.
 * Only `needs_work_order` findings produce work orders.
 */
export function deriveProposedWorkOrders(findings: readonly FindingInput[]): ProposedWorkOrder[] {
  return findings
    .map((finding, index) => ({ finding, index }))
    .filter(({ finding }) => finding.classification === 'needs_work_order')
    .map(({ finding, index }) => ({
      finding_index: index,
      title: deriveTitle(finding.description, finding.area),
      description: finding.description,
      location: finding.area,
      priority: severityToPriority(finding.severity),
    }))
}
