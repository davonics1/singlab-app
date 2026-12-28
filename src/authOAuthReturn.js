// Detection of OAuth / magic-link / password-recovery returns.
//
// Those flows come back to the app with authentication parameters in
// the URL fragment ('#access_token=…' for implicit sign-in,
// '#error=…&error_description=…' when the provider refuses). The app's
// hash router would mistake those for an unknown route, so App.jsx
// captures this on first render — before supabase-js clears the
// tokens from the URL after a successful restore — and lands the user
// on the account page once the initial session state resolves.
//
// Parsing is deliberately tolerant of the legacy malformed form
// ('#account#access_token=…', produced when redirect targets used to
// end in '/#account'): parameters are read from the segment after the
// last '#'. Normal app routes ('#account', '#find-key', '#drums/kit')
// contain no '=' and never match.

export function parseOAuthReturnParams(hash) {
  const raw = String(hash || '')
  const withoutLeadingHash = raw.startsWith('#') ? raw.slice(1) : raw
  const lastSegment =
    withoutLeadingHash.slice(withoutLeadingHash.lastIndexOf('#') + 1)

  const params = new URLSearchParams(lastSegment)
  const accessToken = params.get('access_token')
  const error = params.get('error')
  const errorCode = params.get('error_code')
  const errorDescription = params.get('error_description')

  return {
    hasOAuthReturn: Boolean(accessToken || error || errorCode),
    hasTokens: Boolean(accessToken),
    type: params.get('type'),
    errorDescription: errorDescription || error
  }
}
