import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSessionContext } from '@/lib/auth/session'
import { SignOutButton } from '@/components/SignOutButton'
import { AppNav } from '@/components/AppNav'

/**
 * Authenticated shell for the field app. Server-side session guard: unauthenticated
 * users are redirected to /login before any app UI renders. The header exposes the
 * primary nav (Inspect, Properties) and sign-out.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const ctx = await getSessionContext()
  if (!ctx) redirect('/login')

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3">
        <Link href="/inspect" className="font-semibold">
          Inspoke
        </Link>
        <div className="flex items-center gap-1">
          <AppNav />
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">{children}</main>
    </div>
  )
}
