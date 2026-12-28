# SingLab

SingLab is a browser-based music learning app: find your key by singing,
explore chords and scales, train your ear, record yourself, and keep your
recordings and practice history in your account.

## Tech stack

- React 19 + Vite 8 (plain JavaScript, no TypeScript)
- Supabase (Postgres + Auth + Edge Functions) for accounts and syncing
- Cloudflare R2 (via presigned URLs from the `my-music` Edge Function)
  for recording/file storage
- Deployed on Vercel (`vercel.json` holds cache/security headers)

## Getting started

```bash
npm install
cp .env.example .env   # then set your Supabase URL and anon key
npm run dev
```

Required environment variables (the app fails fast with a clear message
when they are missing):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## Scripts

| Script            | Description                                      |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Start the Vite dev server                        |
| `npm run build`   | Production build to `dist/`                      |
| `npm run preview` | Serve the production build locally               |
| `npm run lint`    | Lint with oxlint                                 |
| `npm test`        | Unit tests (Node test runner)                    |
| `npm run test:e2e`| Playwright browser smoke tests (signed-out)      |

## Layout

- `src/` — the React app (routes live in `src/routing/routeRegistry.js`,
  pages are lazy-loaded from `src/features/PageContent.jsx`)
- `supabase/` — migrations, the `my-music` Edge Function, and the RLS
  isolation tests in `supabase/tests/`
- `e2e/` — Playwright smoke tests
- `public/sounds/` — drum samples (loaded lazily per pad/layer)
