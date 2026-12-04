import { createClient } from '@supabase/supabase-js'

function requireEnvironmentValue(value: string | undefined, name: string) {
  if (!value) {
    throw new Error(`Missing ${name}. Copy .env.example to .env and configure it.`)
  }

  return value
}

export const supabase = createClient(
  requireEnvironmentValue(import.meta.env.VITE_SUPABASE_URL, 'VITE_SUPABASE_URL'),
  requireEnvironmentValue(import.meta.env.VITE_SUPABASE_ANON_KEY, 'VITE_SUPABASE_ANON_KEY')
)
