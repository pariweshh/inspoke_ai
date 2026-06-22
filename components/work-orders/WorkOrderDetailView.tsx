import Link from 'next/link'
import { formatDate } from '@/lib/format'
import { PriorityChip, StatusChip } from '@/components/voice/chips'
import { WorkOrderEditForm } from '@/components/work-orders/WorkOrderEditForm'
import type { WorkOrderDetail } from '@/lib/work-orders/repository'

/**
 * Work order detail: a back link, the title, the current unit / priority / status
 * and a link back to the originating inspection (read-only context), then the
 * edit form for status, priority and the text fields. No assignment in v1.
 */
export function WorkOrderDetailView({ detail }: { detail: WorkOrderDetail }) {
  const { workOrder, unitLabel, propertyName } = detail
  const where = [propertyName, unitLabel].filter(Boolean).join(' · ')

  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <Link href="/work-orders" className="text-sm font-medium text-muted hover:text-text">
          ← All work orders
        </Link>
        <h1 className="text-2xl font-semibold">{workOrder.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <PriorityChip priority={workOrder.priority} />
          <StatusChip status={workOrder.status} />
        </div>
      </header>

      <dl className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 text-sm shadow-card">
        {where ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Unit</dt>
            <dd className="text-right font-medium">{where}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Created</dt>
          <dd className="text-right font-medium">{formatDate(workOrder.created_at)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Inspection</dt>
          <dd className="text-right font-medium">
            {workOrder.inspection_id ? (
              <Link
                href={`/inspections/${workOrder.inspection_id}`}
                className="text-primary hover:text-primary-hover"
              >
                View inspection
              </Link>
            ) : (
              <span className="text-muted">Not linked</span>
            )}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Edit work order</h2>
        <WorkOrderEditForm workOrder={workOrder} />
      </div>
    </section>
  )
}
