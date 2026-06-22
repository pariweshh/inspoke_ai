import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.types'

/**
 * Local dev seed. Creates one demo org + inspector + property + units so you can
 * sign in and run the hero loop. There is no property/unit management UI in v1.
 * Run: `npm run seed` (loads .env.local; uses the service role to bypass RLS).
 * Idempotent: re-running is a no-op once the demo user exists.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceRole) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Is .env.local set?')
  process.exit(1)
}

const DEMO_EMAIL = 'inspector@demo.test'
const DEMO_PASSWORD = 'Password123!'

async function main() {
  const admin = createClient<Database>(url!, serviceRole!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: existing } = await admin.from('users').select('id').eq('email', DEMO_EMAIL).maybeSingle()
  if (existing) {
    console.log(`Seed already present. Sign in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`)
    return
  }

  const { data: org, error: orgError } = await admin
    .from('organizations')
    .insert({ name: 'Demo Property Mgmt' })
    .select('id')
    .single()
  if (orgError || !org) throw orgError ?? new Error('org insert failed')

  const { data: created, error: userError } = await admin.auth.admin.createUser({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    email_confirm: true,
  })
  if (userError || !created.user) throw userError ?? new Error('auth user create failed')

  const { error: profileError } = await admin.from('users').insert({
    id: created.user.id,
    organization_id: org.id,
    email: DEMO_EMAIL,
    full_name: 'Demo Inspector',
    role: 'owner',
  })
  if (profileError) throw profileError

  const { data: property, error: propertyError } = await admin
    .from('properties')
    .insert({ organization_id: org.id, name: 'Riverside Apartments', address_line1: '22 Riverside', city: 'Sydney' })
    .select('id')
    .single()
  if (propertyError || !property) throw propertyError ?? new Error('property insert failed')

  const { error: unitsError } = await admin.from('units').insert([
    { organization_id: org.id, property_id: property.id, unit_label: '4B', floor: '4' },
    { organization_id: org.id, property_id: property.id, unit_label: '5A', floor: '5' },
    { organization_id: org.id, property_id: property.id, unit_label: '12C', floor: '12' },
  ])
  if (unitsError) throw unitsError

  console.log(`Seeded org/user/property/units. Sign in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
