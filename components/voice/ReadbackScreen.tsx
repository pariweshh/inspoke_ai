import type { DraftOutput } from '@/lib/schemas/draft'
import type { UnitCandidate } from '@/lib/schemas/shared'
import { Button } from '@/components/ui/Button'
import { SeverityChip, PriorityChip, NoteChip } from '@/components/voice/chips'

interface ReadbackScreenProps {
  draft: DraftOutput
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
  onChooseCandidate: (candidate: UnitCandidate) => void
}

function capitalize(value: string): string {
  return value.length ? value[0].toUpperCase() + value.slice(1) : value
}

function UnitChooser({
  candidates,
  onChoose,
  onCancel,
}: {
  candidates: UnitCandidate[]
  onChoose: (candidate: UnitCandidate) => void
  onCancel: () => void
}) {
  return (
    <section aria-labelledby="chooser-title" className="flex flex-col gap-4">
      <header>
        <h2 id="chooser-title" className="text-2xl font-semibold">
          Which unit did you mean?
        </h2>
        <p className="text-muted">We found more than one match — choose to continue.</p>
      </header>
      {candidates.length === 0 ? (
        <p className="rounded-card border border-border bg-surface p-4 text-muted shadow-card">
          No matching unit was found. Cancel and say the property and unit again.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {candidates.map((candidate) => (
            <li key={candidate.unit_id}>
              <button
                type="button"
                onClick={() => onChoose(candidate)}
                className="w-full rounded-card border border-border bg-surface p-4 text-left shadow-card transition-colors hover:bg-bg"
              >
                <p className="font-medium">Unit {candidate.unit_label}</p>
                <p className="text-sm text-muted">{candidate.property_name}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="cancel" fullWidth onClick={onCancel}>
        Cancel / re-dictate
      </Button>
    </section>
  )
}

/**
 * The read-back safety gate. Lists the resolved unit, every finding (with a
 * severity chip) and every proposed work order (with a priority chip + location)
 * so it is skimmable at arm's length. NOTHING commits except the explicit
 * Confirm — confirmation is all-or-nothing in v1 (no per-item selection).
 */
export function ReadbackScreen({ draft, busy = false, onConfirm, onCancel, onChooseCandidate }: ReadbackScreenProps) {
  if (draft.status === 'needs_clarification') {
    return <UnitChooser candidates={draft.candidates ?? []} onChoose={onChooseCandidate} onCancel={onCancel} />
  }

  const unit = draft.resolved_unit

  return (
    <section aria-labelledby="readback-title" className="flex flex-col gap-6 pb-28">
      <header>
        <h2 id="readback-title" className="text-2xl font-semibold">
          Confirm inspection
        </h2>
        {unit ? (
          <p className="text-muted">
            {unit.property_name} · Unit {unit.unit_label}
          </p>
        ) : null}
      </header>

      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Findings</h3>
        <ul className="flex flex-col gap-3">
          {draft.findings.map((finding, index) => (
            <li key={index} className="rounded-card border border-border bg-surface p-4 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">
                  {finding.area ? `${capitalize(finding.area)}: ` : ''}
                  {finding.description}
                </p>
                {finding.classification === 'needs_work_order' ? (
                  <SeverityChip level={finding.severity ?? 'medium'} />
                ) : (
                  <NoteChip />
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {draft.proposed_work_orders.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Work orders to create ({draft.proposed_work_orders.length})
          </h3>
          <ul className="flex flex-col gap-3">
            {draft.proposed_work_orders.map((workOrder, index) => (
              <li key={index} className="rounded-card border border-border bg-surface p-4 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{workOrder.title}</p>
                    {workOrder.location ? (
                      <p className="text-sm text-muted">Location: {workOrder.location}</p>
                    ) : null}
                  </div>
                  <PriorityChip priority={workOrder.priority} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-bg/90 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-md flex-col gap-3">
          <Button variant="confirm" fullWidth onClick={onConfirm} disabled={busy}>
            {busy ? 'Saving…' : 'Confirm & create'}
          </Button>
          <Button variant="cancel" fullWidth onClick={onCancel} disabled={busy}>
            Cancel / re-dictate
          </Button>
        </div>
      </div>
    </section>
  )
}
