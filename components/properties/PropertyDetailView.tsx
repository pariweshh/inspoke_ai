'use client'

import Link from 'next/link'
import { PropertyForm } from '@/components/properties/PropertyForm'
import { UnitsSection } from '@/components/properties/UnitsSection'
import type { Property } from '@/lib/properties/repository'
import type { Unit } from '@/lib/units/repository'

/**
 * Property detail view: a back link, the property title, the edit form, and the
 * units management section (list / add / edit).
 */
export function PropertyDetailView({ property, units }: { property: Property; units: Unit[] }) {
  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <Link href="/properties" className="text-sm font-medium text-muted hover:text-text">
          ← All properties
        </Link>
        <h1 className="text-3xl font-semibold">{property.name}</h1>
      </header>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Property details</h2>
        <PropertyForm mode="edit" property={property} />
      </div>

      <UnitsSection propertyId={property.id} units={units} />
    </section>
  )
}
