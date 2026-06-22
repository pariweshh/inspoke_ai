import type { SeverityLevel, WorkOrderPriority, WorkOrderStatus } from '@/lib/schemas/shared'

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

const STATUS: Record<WorkOrderStatus, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-status-open-surface text-status-open' },
  in_progress: { label: 'In progress', className: 'bg-status-progress-surface text-status-progress' },
  on_hold: { label: 'On hold', className: 'bg-status-hold-surface text-status-hold' },
  completed: { label: 'Completed', className: 'bg-status-done-surface text-status-done' },
  cancelled: { label: 'Cancelled', className: 'bg-status-cancelled-surface text-status-cancelled' },
}

// Color is always paired with a text label so severity/priority/status never rely on color alone.
export function SeverityChip({ level }: { level: SeverityLevel }) {
  const item = SEVERITY[level]
  return <span className={`${CHIP_BASE} ${item.className}`}>Severity: {item.label}</span>
}

export function PriorityChip({ priority }: { priority: WorkOrderPriority }) {
  const item = PRIORITY[priority]
  return <span className={`${CHIP_BASE} ${item.className}`}>Priority: {item.label}</span>
}

export function StatusChip({ status }: { status: WorkOrderStatus }) {
  const item = STATUS[status]
  return <span className={`${CHIP_BASE} ${item.className}`}>Status: {item.label}</span>
}

export function NoteChip() {
  return <span className={`${CHIP_BASE} bg-sev-low-surface text-sev-low`}>Note only</span>
}
