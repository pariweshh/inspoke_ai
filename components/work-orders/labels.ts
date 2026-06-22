import type { WorkOrderPriority, WorkOrderStatus } from '@/lib/schemas/shared'

/**
 * Ordered option lists for the work-order edit form and filters. The order
 * follows the status lifecycle (open → in_progress → on_hold → completed →
 * cancelled) so the dropdown reads the way the work actually progresses.
 */
export const WORK_ORDER_STATUS_OPTIONS: ReadonlyArray<{ value: WorkOrderStatus; label: string }> = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export const WORK_ORDER_PRIORITY_OPTIONS: ReadonlyArray<{ value: WorkOrderPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]
