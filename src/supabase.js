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

// detectSessionInUrl must stay enabled: OAuth, magic-link and
// password-recovery flows return to the app with tokens in the URL
// fragment, and supabase-js only restores the session from them when
// this is on. Redirect targets for those flows must NOT contain their
// own '#fragment' (e.g. '/#account') — GoTrue appends the token
// fragment after it, producing '#account#access_token=…' which the
// client cannot parse. App.jsx handles post-login landing instead.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true
  }
})
