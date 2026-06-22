'use client'

import { useState } from 'react'
import type { FindingInput, FindingClassification, SeverityLevel } from '@/lib/schemas/shared'
import type { UnitOption } from '@/lib/units/repository'
import { Button } from '@/components/ui/Button'
import { MicButton, type MicState } from '@/components/voice/MicButton'

interface CaptureScreenProps {
  voiceEnabled: boolean
  micState: MicState
  transcript: string
  busy: boolean
  error: string | null
  units: UnitOption[]
  onToggleMic: () => void
  /** Manual path: the picked unit id (server re-verifies it) + the findings. */
  onSubmit: (selectedUnitId: string, findings: FindingInput[]) => void
}

interface DraftRow {
  description: string
  area: string
  classification: FindingClassification
  severity: SeverityLevel
}

const NEW_ROW: DraftRow = { description: '', area: '', classification: 'needs_work_order', severity: 'medium' }
const FIELD = 'min-h-[44px] w-full rounded-control border border-border bg-surface px-3 text-base focus-visible:outline-none'

export function CaptureScreen({
  voiceEnabled,
  micState,
  transcript,
  busy,
  error,
  units,
  onToggleMic,
  onSubmit,
}: CaptureScreenProps) {
  const [selectedUnitId, setSelectedUnitId] = useState('')
  const [rows, setRows] = useState<DraftRow[]>([{ ...NEW_ROW }])

  function updateRow(index: number, patch: Partial<DraftRow>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }
  function addRow() {
    setRows((prev) => [...prev, { ...NEW_ROW }])
  }
  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index))
  }

  function submit() {
    const findings: FindingInput[] = rows
      .filter((row) => row.description.trim().length > 0)
      .map((row) => ({
        description: row.description.trim(),
        area: row.area.trim() || undefined,
        classification: row.classification,
        severity: row.classification === 'needs_work_order' ? row.severity : undefined,
      }))
    if (!selectedUnitId || findings.length === 0) return
    onSubmit(selectedUnitId, findings)
  }

  const canSubmit = selectedUnitId.length > 0 && rows.some((row) => row.description.trim().length > 0)

  return (
    <section className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-semibold">New inspection</h1>
        <p className="text-muted">
          {voiceEnabled ? 'Say the unit, then each finding. Or enter them below.' : 'Pick the unit, then add each finding.'}
        </p>
      </header>

      {voiceEnabled ? (
        <div className="flex flex-col items-center gap-4 rounded-card border border-border bg-surface p-6 shadow-card">
          <MicButton state={micState} onClick={onToggleMic} disabled={busy} />
          <div className="min-h-[3rem] w-full rounded-control bg-bg p-3 text-sm text-muted" aria-live="polite">
            {transcript || 'Your words will appear here as you speak.'}
          </div>
        </div>
      ) : (
        <p className="rounded-card border border-border bg-surface p-3 text-sm text-muted">
          Voice is off (no Vapi key configured). Use manual entry below — the draft → confirm → commit
          flow is identical.
        </p>
      )}

      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Unit
          <select
            className={FIELD}
            value={selectedUnitId}
            onChange={(event) => setSelectedUnitId(event.target.value)}
            aria-label="Unit"
          >
            <option value="">Choose a unit…</option>
            {units.map((unit) => (
              <option key={unit.unit_id} value={unit.unit_id}>
                {unit.unit_label} — {unit.property_name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Findings</h2>
          {rows.map((row, index) => (
            <div key={index} className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4 shadow-card">
              <input
                className={FIELD}
                placeholder="Description (e.g. Kitchen tap is dripping)"
                value={row.description}
                onChange={(event) => updateRow(index, { description: event.target.value })}
              />
              <input
                className={FIELD}
                placeholder="Area (optional, e.g. kitchen)"
                value={row.area}
                onChange={(event) => updateRow(index, { area: event.target.value })}
              />
              <div className="flex gap-2">
                <select
                  aria-label="Classification"
                  className={FIELD}
                  value={row.classification}
                  onChange={(event) => updateRow(index, { classification: event.target.value as FindingClassification })}
                >
                  <option value="needs_work_order">Needs work order</option>
                  <option value="note_only">Note only</option>
                </select>
                <select
                  aria-label="Severity"
                  className={FIELD}
                  value={row.severity}
                  disabled={row.classification !== 'needs_work_order'}
                  onChange={(event) => updateRow(index, { severity: event.target.value as SeverityLevel })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              {rows.length > 1 ? (
                <button type="button" onClick={() => removeRow(index)} className="self-start text-sm font-medium text-cancel">
                  Remove
                </button>
              ) : null}
            </div>
          ))}
          <Button variant="secondary" onClick={addRow}>
            + Add finding
          </Button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-cancel">
          {error}
        </p>
      ) : null}

      <Button variant="primary" fullWidth onClick={submit} disabled={busy || !canSubmit}>
        {busy ? 'Working…' : 'Review draft'}
      </Button>
    </section>
  )
}
