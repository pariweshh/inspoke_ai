'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { SelectField } from '@/components/ui/SelectField'
import { WORK_ORDER_STATUS_OPTIONS } from '@/components/work-orders/labels'
import type { UnitOption } from '@/lib/units/repository'

interface WorkOrderFiltersProps {
  units: UnitOption[]
  selectedUnit?: string
  selectedStatus?: string
}

/**
 * Unit + status filters for the work-orders list. Filtering is driven through the
 * URL query (so a filtered view is shareable and survives refresh); the server
 * component re-reads the query and runs the RLS-scoped query. An empty value
 * clears that filter.
 */
export function WorkOrderFilters({ units, selectedUnit, selectedStatus }: WorkOrderFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    const query = params.toString()
    router.push(query ? `${pathname}?${query}` : pathname)
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <SelectField
        label="Unit"
        value={selectedUnit ?? ''}
        onChange={(event) => setParam('unit', event.target.value)}
      >
        <option value="">All units</option>
        {units.map((unit) => (
          <option key={unit.unit_id} value={unit.unit_id}>
            {[unit.property_name, unit.unit_label].filter(Boolean).join(' · ')}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Status"
        value={selectedStatus ?? ''}
        onChange={(event) => setParam('status', event.target.value)}
      >
        <option value="">All statuses</option>
        {WORK_ORDER_STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </SelectField>
    </div>
  )
}
