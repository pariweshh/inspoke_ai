'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import type { Unit } from '@/lib/units/repository'

interface UnitFormProps {
  mode: 'create' | 'edit'
  propertyId: string
  unit?: Unit
  onDone?: () => void
  onCancel?: () => void
}

/**
 * Create/edit form for a unit within a property. POSTs to /api/units (with the
 * property_id, which the server re-verifies against the caller's org) or PATCHes
 * /api/units/[id] (label/floor only). organization_id is set server-side.
 */
export function UnitForm({ mode, propertyId, unit, onDone, onCancel }: UnitFormProps) {
  const router = useRouter()
  const [unitLabel, setUnitLabel] = useState(unit?.unit_label ?? '')
  const [floor, setFloor] = useState(unit?.floor ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!unitLabel.trim()) return
    setBusy(true)
    setError(null)

    const url = mode === 'create' ? '/api/units' : `/api/units/${unit!.id}`
    const method = mode === 'create' ? 'POST' : 'PATCH'
    const payload =
      mode === 'create'
        ? { property_id: propertyId, unit_label: unitLabel.trim(), floor: floor.trim() }
        : { unit_label: unitLabel.trim(), floor: floor.trim() }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error ?? 'Could not save the unit.')
      }
      if (mode === 'create') {
        setUnitLabel('')
        setFloor('')
      }
      router.refresh()
      onDone?.()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the unit.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-card"
    >
      <TextField
        label="Unit label"
        required
        value={unitLabel}
        onChange={(event) => setUnitLabel(event.target.value)}
        maxLength={60}
        placeholder="e.g. 4B"
        autoFocus
      />
      <TextField
        label="Floor"
        value={floor}
        onChange={(event) => setFloor(event.target.value)}
        maxLength={30}
        placeholder="Optional, e.g. 2"
      />

      {error ? (
        <p role="alert" className="text-sm font-medium text-cancel">
          {error}
        </p>
      ) : null}

      <div className="flex gap-3">
        <Button type="submit" variant="primary" fullWidth disabled={busy || !unitLabel.trim()}>
          {busy ? 'Saving…' : mode === 'create' ? 'Add unit' : 'Save changes'}
        </Button>
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}
