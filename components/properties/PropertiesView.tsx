'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { PropertyForm } from '@/components/properties/PropertyForm'
import type { Property } from '@/lib/properties/repository'

function formatLocation(property: Property): string {
  return [property.address_line1, property.city, property.state, property.postal_code]
    .filter(Boolean)
    .join(', ')
}

/**
 * Properties list + inline create form. Each property links to its detail page
 * (edit + units). Empty state guides a first-run user to add their first
 * property so they're never staring at a blank screen (field-ui).
 */
export function PropertiesView({ properties }: { properties: Property[] }) {
  const [adding, setAdding] = useState(false)

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Properties</h1>
          <p className="text-muted">Manage the properties and units you inspect.</p>
        </div>
        {!adding ? (
          <Button variant="primary" onClick={() => setAdding(true)}>
            + Add
          </Button>
        ) : null}
      </header>

      {adding ? (
        <PropertyForm mode="create" onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />
      ) : null}

      {properties.length === 0 && !adding ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-border bg-surface p-6 shadow-card">
          <h2 className="text-xl font-semibold">No properties yet</h2>
          <p className="text-muted">Add your first property, then add the units you’ll inspect.</p>
          <Button variant="primary" onClick={() => setAdding(true)}>
            Add your first property
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {properties.map((property) => {
            const location = formatLocation(property)
            return (
              <li key={property.id}>
                <Link
                  href={`/properties/${property.id}`}
                  className="block rounded-card border border-border bg-surface p-4 shadow-card transition-colors hover:bg-bg"
                >
                  <p className="font-medium">{property.name}</p>
                  {location ? <p className="text-sm text-muted">{location}</p> : null}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
