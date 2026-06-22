/**
 * Centralized, validated access to environment variables.
 * Fails fast with a clear message when a required variable is missing.
 * Server-only secrets must never be read on the client.
 */
function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

export const env = {
  supabaseUrl: (): string => required('NEXT_PUBLIC_SUPABASE_URL'),
  supabaseAnonKey: (): string => required('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  // Server-only. Bypasses RLS — never expose to the client.
  supabaseServiceRoleKey: (): string => required('SUPABASE_SERVICE_ROLE_KEY'),
}
