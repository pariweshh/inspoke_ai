import Link from 'next/link'
import { formatDate } from '@/lib/format'
import { SeverityChip, PriorityChip, StatusChip, NoteChip } from '@/components/voice/chips'
import {
  INSPECTION_TYPE_LABEL,
  INSPECTION_STATUS_LABEL,
} from '@/components/inspections/labels'
import type { InspectionDetail, Finding } from '@/lib/inspections/repository'
import type { WorkOrderListItem } from '@/lib/work-orders/repository'

interface InspectionDetailViewProps {
  detail: InspectionDetail
  findings: Finding[]
  workOrders: WorkOrderListItem[]
}

const CHIP_BASE =
  'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap'

function FindingCard({ finding }: { finding: Finding }) {
  return (
    <li className="rounded-card border border-border bg-surface p-4 shadow-card">
      <p className="font-medium">{finding.description}</p>
      {finding.area ? <p className="mt-1 text-sm text-muted">Area: {finding.area}</p> : null}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {finding.classification === 'note_only' ? (
          <NoteChip />
        ) : (
          <span className={`${CHIP_BASE} bg-pri-medium-surface text-pri-medium`}>
            Needs work order
          </span>
        )}
        {finding.severity ? <SeverityChip level={finding.severity} /> : null}
      </div>
    </li>
  )
}

function WorkOrderCard({ workOrder }: { workOrder: WorkOrderListItem }) {
  return (
    <li>
      <Link
        href={`/work-orders/${workOrder.id}`}
        className="block rounded-card border border-border bg-surface p-4 shadow-card transition-colors hover:bg-bg"
      >
        <p className="font-medium">{workOrder.title}</p>
        {workOrder.location ? (
          <p className="mt-1 text-sm text-muted">Location: {workOrder.location}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <PriorityChip priority={workOrder.priority} />
          <StatusChip status={workOrder.status} />
        </div>
      </Link>
    </li>
  )
}

/**
 * Read-only inspection detail: a header with where/when/type/status, the spoken
 * summary, the findings (with classification + severity), and the work orders it
 * generated. When all findings were note-only, the work-orders section clearly
 * states none were generated rather than showing a blank area (field-ui).
 */
export function InspectionDetailView({ detail, findings, workOrders }: InspectionDetailViewProps) {
  const { inspection, unitLabel, propertyName } = detail
  const where = [propertyName, unitLabel].filter(Boolean).join(' · ')

  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <Link href="/inspections" className="text-sm font-medium text-muted hover:text-text">
          ← All inspections
        </Link>
        <h1 className="text-2xl font-semibold">{where || 'Inspection'}</h1>
        <p className="text-sm text-muted">
          {INSPECTION_TYPE_LABEL[inspection.type]} · {INSPECTION_STATUS_LABEL[inspection.status]} ·{' '}
          {formatDate(inspection.conducted_at)}
        </p>
        {inspection.summary ? (
          <p className="mt-1 rounded-card border border-border bg-surface p-4 text-sm shadow-card">
            {inspection.summary}
          </p>
        ) : null}
      </header>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Findings ({findings.length})
        </h2>
        {findings.length === 0 ? (
          <p className="text-muted">No findings were recorded for this inspection.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {findings.map((finding) => (
              <FindingCard key={finding.id} finding={finding} />
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Work orders ({workOrders.length})
        </h2>
        {workOrders.length === 0 ? (
          <p className="rounded-card border border-border bg-surface p-4 text-muted shadow-card">
            No work orders generated — every finding was noted only.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {workOrders.map((workOrder) => (
              <WorkOrderCard key={workOrder.id} workOrder={workOrder} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
