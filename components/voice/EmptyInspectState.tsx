import Link from 'next/link'

/**
 * Shown on the New Inspection page when the caller's org has no units yet — so a
 * first-run user is never typing into a void. Links to the Properties area where
 * they add a property and unit before inspecting (field-ui empty state).
 */
export function EmptyInspectState() {
  return (
    <section className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-semibold">New inspection</h1>
      </header>
      <div className="flex flex-col items-start gap-3 rounded-card border border-border bg-surface p-6 shadow-card">
        <h2 className="text-xl font-semibold">Add a property and unit before you can inspect</h2>
        <p className="text-muted">
          You don’t have any units yet. Create a property and at least one unit, then come back to
          run an inspection.
        </p>
        <Link
          href="/properties"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-control bg-primary px-5 text-base font-semibold text-on-primary hover:bg-primary-hover active:bg-primary-active"
        >
          Go to Properties
        </Link>
      </div>
    </section>
  )
}
