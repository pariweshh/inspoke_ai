import type { Inspection } from '@/lib/inspections/repository'

/** Human labels for the inspection_type enum, shared by the list and detail views. */
export const INSPECTION_TYPE_LABEL: Record<Inspection['type'], string> = {
  move_in: 'Move-in',
  move_out: 'Move-out',
  routine: 'Routine',
  turnover: 'Turnover',
  other: 'Other',
}

/** Human labels for the inspection_status enum. */
export const INSPECTION_STATUS_LABEL: Record<Inspection['status'], string> = {
  in_progress: 'In progress',
  completed: 'Completed',
}
