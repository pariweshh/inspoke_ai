'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import type { Property } from '@/lib/properties/repository'

interface PropertyFormProps {
  mode: 'create' | 'edit'
  property?: Property
  onDone?: () => void
  onCancel?: () => void
}

/**
 * Create/edit form for a property. POSTs to /api/properties (create) or PATCHes
 * /api/properties/[id] (edit); organization_id is set server-side from the
 * session, never sent from here. On success it refreshes the server component so
 * the list reflects the change.
 */
export function PropertyForm({ mode, property, onDone, onCancel }: PropertyFormProps) {
  const router = useRouter()
  const [name, setName] = useState(property?.name ?? '')
  const [addressLine1, setAddressLine1] = useState(property?.address_line1 ?? '')
  const [city, setCity] = useState(property?.city ?? '')
  const [stateField, setStateField] = useState(property?.state ?? '')
  const [postalCode, setPostalCode] = useState(property?.postal_code ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError(null)

    const payload = {
      name: name.trim(),
      address_line1: addressLine1.trim(),
      city: city.trim(),
      state: stateField.trim(),
      postal_code: postalCode.trim(),
    }
    const url = mode === 'create' ? '/api/properties' : `/api/properties/${property!.id}`
    const method = mode === 'create' ? 'POST' : 'PATCH'

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(data.error ?? 'Could not save the property.')
      }
      if (mode === 'create') {
        setName('')
        setAddressLine1('')
        setCity('')
        setStateField('')
        setPostalCode('')
      }
      router.refresh()
      onDone?.()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the property.')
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
        label="Property name"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={200}
        autoFocus={mode === 'create'}
      />
      <TextField
        label="Address"
        value={addressLine1}
        onChange={(event) => setAddressLine1(event.target.value)}
        maxLength={200}
        autoComplete="address-line1"
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="City"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          maxLength={120}
          autoComplete="address-level2"
        />
        <TextField
          label="State"
          value={stateField}
          onChange={(event) => setStateField(event.target.value)}
          maxLength={120}
          autoComplete="address-level1"
        />
      </div>
      <TextField
        label="Postal code"
        value={postalCode}
        onChange={(event) => setPostalCode(event.target.value)}
        maxLength={32}
        autoComplete="postal-code"
      />

      {error ? (
        <p role="alert" className="text-sm font-medium text-cancel">
          {error}
        </p>
      ) : null}

      <div className="flex gap-3">
        <Button type="submit" variant="primary" fullWidth disabled={busy || !name.trim()}>
          {busy ? 'Saving…' : mode === 'create' ? 'Add property' : 'Save changes'}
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
