/**
 * Presentation helpers shared across list/detail views. Kept tiny and pure so
 * inspections and work orders format dates identically (DRY).
 */

/** A short, readable date for field lists, e.g. "22 Jun 2026". Falls back to the
 *  raw value if it can't be parsed, so a bad timestamp never blanks the UI. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
