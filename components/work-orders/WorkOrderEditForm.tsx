'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { SelectField } from '@/components/ui/SelectField'
import {
  WORK_ORDER_STATUS_OPTIONS,
  WORK_ORDER_PRIORITY_OPTIONS,
} from '@/components/work-orders/labels'
import type { WorkOrder } from '@/lib/work-orders/repository'
import type { WorkOrderPriority, WorkOrderStatus } from '@/lib/schemas/shared'

const MAX_TITLE = 200
const MAX_DESCRIPTION = 1000
const MAX_LOCATION = 120

/**
 * Edit form for a work order. PATCHes /api/work-orders/[id]; organization_id,
 * unit, inspection and assignee are server-controlled and never sent from here.
 * status/priority are validated against the locked enums server-side. On success
 * it refreshes the server component so the view reflects the saved change.
 */
export function WorkOrderEditForm({ workOrder }: { workOrder: WorkOrder }) {
  const router = useRouter()
  const [title, setTitle] = useState(workOrder.title)
  const [description, setDescription] = useState(workOrder.description ?? '')
  const [location, setLocation] = useState(workOrder.location ?? '')
  const [status, setStatus] = useState<WorkOrderStatus>(workOrder.status)
  const [priority, setPriority] = useState<WorkOrderPriority>(workOrder.priority)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    setError(null)
    setSaved(false)

    const payload = {
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      status,
      priority,
    }

    try {
      const res = await fetch(`/api/work-orders/${workOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error ?? 'Could not save the work order.')
      }
      setSaved(true)
      router.refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the work order.')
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
        label="Title"
        required
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={MAX_TITLE}
      />

      <label className="flex flex-col gap-1 text-sm font-medium">
        <span>Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={MAX_DESCRIPTION}
          rows={4}
          className="w-full rounded-control border border-border bg-surface px-3 py-2 text-base focus-visible:outline-none"
        />
      </label>

      <TextField
        label="Location"
        value={location}
        onChange={(event) => setLocation(event.target.value)}
        maxLength={MAX_LOCATION}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SelectField
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value as WorkOrderStatus)}
        >
          {WORK_ORDER_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value as WorkOrderPriority)}
        >
          {WORK_ORDER_PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-cancel">
          {error}
        </p>
      ) : null}
      {saved && !error ? (
        <p role="status" className="text-sm font-medium text-confirm">
          Changes saved.
        </p>
      ) : null}

      <Button type="submit" variant="primary" fullWidth disabled={busy || !title.trim()}>
        {busy ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  )
}
