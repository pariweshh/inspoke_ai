import Link from 'next/link'
import { formatDate } from '@/lib/format'
import { INSPECTION_TYPE_LABEL } from '@/components/inspections/labels'
import type { InspectionListItem } from '@/lib/inspections/repository'

function workOrderSummary(count: number): string {
  if (count === 0) return 'No work orders'
  return `${count} work order${count === 1 ? '' : 's'}`
}

/**
 * Read-only inspections list, most recent first. Each row links to its detail
 * (findings + generated work orders). Empty state guides a first-run user to
 * start an inspection so they're never staring at a blank screen (field-ui).
 */
export function InspectionsView({ inspections }: { inspections: InspectionListItem[] }) {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold">Inspections</h1>
        <p className="text-muted">Every inspection you’ve completed, newest first.</p>
      </header>

      {inspections.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-border bg-surface p-6 shadow-card">
          <h2 className="text-xl font-semibold">No inspections yet</h2>
          <p className="text-muted">
            Start your first inspection and your findings and work orders will show up here.
          </p>
          <Link
            href="/inspect"
            className="inline-flex min-h-[44px] items-center rounded-control bg-primary px-5 font-semibold text-on-primary hover:bg-primary-hover"
          >
            Start an inspection
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {inspections.map((inspection) => {
            const where = [inspection.propertyName, inspection.unitLabel].filter(Boolean).join(' · ')
            return (
              <li key={inspection.id}>
                <Link
                  href={`/inspections/${inspection.id}`}
                  className="block rounded-card border border-border bg-surface p-4 shadow-card transition-colors hover:bg-bg"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{where || 'Unit'}</p>
                    <span className="shrink-0 text-sm text-muted">
                      {formatDate(inspection.conductedAt)}
                    </span>
                  </div>
                  {inspection.summary ? (
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{inspection.summary}</p>
                  ) : null}
                  <div className="mt-2 flex items-center gap-2 text-sm text-muted">
                    <span>{INSPECTION_TYPE_LABEL[inspection.type]}</span>
                    <span aria-hidden="true">•</span>
                    <span>{workOrderSummary(inspection.workOrderCount)}</span>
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
