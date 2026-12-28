import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail fast with a diagnosable message instead of supabase-js's own
  // initialization error. This runs at module import, before React
  // renders (so no error boundary can catch it), which is why the
  // remedy is spelled out in the message itself.
  throw new Error(
    'SingLab is not configured: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set ' +
      'in the environment (locally in .env.local; in production via the Vercel dashboard).'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
