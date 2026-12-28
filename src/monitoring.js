// Optional production error monitoring.
//
// When VITE_SENTRY_DSN is not configured this module is a no-op and the
// Sentry SDK is never downloaded — the dynamic import below only runs
// with a DSN set, so the initial bundle and signed-out smoke tests are
// unaffected. To enable: create a free Sentry project (browser client
// DSN) and set VITE_SENTRY_DSN in Vercel (Production + Preview) and/or
// a local .env file. See .env.example.
//
// Deliberately errors-only: no performance tracing (tracesSampleRate 0),
// no session replay, and no personal data sent by default.

let sentryClient = null

export async function initMonitoring() {
  const dsn = import.meta.env?.VITE_SENTRY_DSN
  if (!dsn || sentryClient) return

  try {
    const Sentry = await import('@sentry/react')
    Sentry.init({
      dsn,
      environment: import.meta.env?.MODE || 'production',
      sendDefaultPii: false,
      tracesSampleRate: 0,
      integrations: []
    })
    sentryClient = Sentry
  } catch {
    // Monitoring must never break app startup.
  }
}

export function captureError(error, context = {}) {
  try {
    sentryClient?.captureException(error, { extra: context })
  } catch {
    // Reporting an error must never throw into the app.
  }
}
