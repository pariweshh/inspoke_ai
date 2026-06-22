'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/inspect', label: 'Inspect' },
  { href: '/inspections', label: 'Inspections' },
  { href: '/work-orders', label: 'Work orders' },
  { href: '/properties', label: 'Properties' },
] as const

/**
 * Primary in-app navigation for logged-in users. Highlights the active section
 * (aria-current + color) and keeps ≥44px tap targets for one-handed field use.
 */
export function AppNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Primary" className="flex items-center gap-1">
      {LINKS.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-[44px] items-center rounded-control px-3 text-sm font-medium ${
              active ? 'text-primary' : 'text-muted hover:text-text'
            }`}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
