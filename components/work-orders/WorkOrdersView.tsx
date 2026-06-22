import Link from 'next/link'
import { formatDate } from '@/lib/format'
import { PriorityChip, StatusChip } from '@/components/voice/chips'
import { WorkOrderFilters } from '@/components/work-orders/WorkOrderFilters'
import type { WorkOrderListItem } from '@/lib/work-orders/repository'
import type { WorkOrderFilters as Filters } from '@/lib/schemas/work-order'
import type { UnitOption } from '@/lib/units/repository'

interface WorkOrdersViewProps {
  workOrders: WorkOrderListItem[]
  units: UnitOption[]
  filters: Filters
}

/**
 * Work orders list with unit + status filters. Each row links to its detail
 * (view + edit). Empty states distinguish "none exist yet" from "none match the
 * current filters" so the screen is never a confusing blank (field-ui).
 */
export function WorkOrdersView({ workOrders, units, filters }: WorkOrdersViewProps) {
  const hasFilters = Boolean(filters.unit_id || filters.status)

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">Work orders</h1>
        <p className="text-muted">Repairs raised from your inspections, newest first.</p>
      </header>

      <WorkOrderFilters
        units={units}
        selectedUnit={filters.unit_id}
        selectedStatus={filters.status}
      />

      {workOrders.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-border bg-surface p-6 shadow-card">
          {hasFilters ? (
            <>
              <h2 className="text-xl font-semibold">No work orders match these filters</h2>
              <p className="text-muted">Try a different unit or status.</p>
              <Link href="/work-orders" className="font-medium text-primary hover:text-primary-hover">
                Clear filters
              </Link>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold">No work orders yet</h2>
              <p className="text-muted">
                Work orders appear here when an inspection records a finding that needs repair.
              </p>
            </>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {workOrders.map((workOrder) => {
            const where = [workOrder.propertyName, workOrder.unitLabel].filter(Boolean).join(' · ')
            return (
              <li key={workOrder.id}>
                <Link
                  href={`/work-orders/${workOrder.id}`}
                  className="block rounded-card border border-border bg-surface p-4 shadow-card transition-colors hover:bg-bg"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{workOrder.title}</p>
                    <span className="shrink-0 text-sm text-muted">
                      {formatDate(workOrder.createdAt)}
                    </span>
                  </div>
                  {where ? <p className="mt-1 text-sm text-muted">{where}</p> : null}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <PriorityChip priority={workOrder.priority} />
                    <StatusChip status={workOrder.status} />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
