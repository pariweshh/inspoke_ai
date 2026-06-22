import type { SeverityLevel, WorkOrderPriority } from '@/lib/schemas/shared'

const CHIP_BASE = 'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap'

const SEVERITY: Record<SeverityLevel, { label: string; className: string }> = {
  low: { label: 'Low', className: 'bg-sev-low-surface text-sev-low' },
  medium: { label: 'Medium', className: 'bg-sev-medium-surface text-sev-medium' },
  high: { label: 'High', className: 'bg-sev-high-surface text-sev-high' },
}

const PRIORITY: Record<WorkOrderPriority, { label: string; className: string }> = {
  low: { label: 'Low', className: 'bg-pri-low-surface text-pri-low' },
  medium: { label: 'Medium', className: 'bg-pri-medium-surface text-pri-medium' },
  high: { label: 'High', className: 'bg-pri-high-surface text-pri-high' },
  urgent: { label: 'Urgent', className: 'bg-pri-urgent-surface text-pri-urgent' },
}

// Color is always paired with a text label so severity/priority never rely on color alone.
export function SeverityChip({ level }: { level: SeverityLevel }) {
  const item = SEVERITY[level]
  return <span className={`${CHIP_BASE} ${item.className}`}>Severity: {item.label}</span>
}

export function PriorityChip({ priority }: { priority: WorkOrderPriority }) {
  const item = PRIORITY[priority]
  return <span className={`${CHIP_BASE} ${item.className}`}>Priority: {item.label}</span>
}

export function NoteChip() {
  return <span className={`${CHIP_BASE} bg-sev-low-surface text-sev-low`}>Note only</span>
}
