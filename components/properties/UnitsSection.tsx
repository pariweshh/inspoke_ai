'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { UnitForm } from '@/components/properties/UnitForm'
import type { Unit } from '@/lib/units/repository'

/**
 * Units list within a property, with inline add and per-unit edit. Empty state
 * tells a first-run user exactly what to do next (field-ui), so a property with
 * no units is never a dead end.
 */
export function UnitsSection({ propertyId, units }: { propertyId: string; units: Unit[] }) {
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Units</h2>
        {!adding ? (
          <Button variant="secondary" onClick={() => setAdding(true)}>
            + Add unit
          </Button>
        ) : null}
      </div>

      {adding ? (
        <UnitForm
          mode="create"
          propertyId={propertyId}
          onDone={() => setAdding(false)}
          onCancel={() => setAdding(false)}
        />
      ) : null}

      {units.length === 0 && !adding ? (
        <p className="rounded-card border border-border bg-surface p-4 text-muted shadow-card">
          No units yet. Add a unit to start inspecting it.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {units.map((unit) =>
            editingId === unit.id ? (
              <li key={unit.id}>
                <UnitForm
                  mode="edit"
                  propertyId={propertyId}
                  unit={unit}
                  onDone={() => setEditingId(null)}
                  onCancel={() => setEditingId(null)}
                />
              </li>
            ) : (
              <li
                key={unit.id}
                className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-card"
              >
                <div>
                  <p className="font-medium">Unit {unit.unit_label}</p>
                  {unit.floor ? <p className="text-sm text-muted">Floor {unit.floor}</p> : null}
                </div>
                <Button variant="secondary" onClick={() => setEditingId(unit.id)}>
                  Edit
                </Button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}
