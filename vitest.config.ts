import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'

/**
 * Integration tests run against the local Supabase stack. We load .env.local so
 * the Supabase URL / keys are available, and alias `@` to the project root to
 * match the app's import paths.
 */
export default defineConfig(({ mode }) => ({
  resolve: {
    alias: { '@': import.meta.dirname },
  },
  test: {
    environment: 'node',
    env: loadEnv(mode, process.cwd(), ''),
    testTimeout: 30000,
    hookTimeout: 30000,
  },
}))
