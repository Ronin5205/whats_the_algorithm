# Deployment

The app is a static Vite/React bundle that talks straight to Supabase from the
browser. There is no server of our own to run — hosting is "upload `dist/`" —
so most of the work here is Supabase configuration.

The `scripts/` and `server/` directories are **not** part of the deployment.
They are local tooling for scraping and importing problems and need the secret
key, which must never reach a browser build.

---

## 1. Environment variables

Copy `.env.example` to `.env` locally; set the same `VITE_`-prefixed pair in
your host's build environment.

| Variable | Where it's used | Notes |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | browser bundle | Project URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | browser bundle | The **publishable (anon)** key. |
| `SUPABASE_URL` | `scripts/`, `server/` | Local only. |
| `SUPABASE_SECRET_KEY` | `scripts/`, `server/` | Local only. Bypasses RLS. |
| `SUPABASE_PASSWORD` | Supabase CLI | Local only. |

> Vite inlines every `VITE_`-prefixed value into the public bundle at build
> time. Only ever put the publishable key there — the secret key would be
> readable by anyone who opens devtools. `src/lib/supabase.ts` throws at startup
> if either value is missing, so a misconfigured build fails loudly rather than
> silently rendering an empty quiz.

These are read at **build** time, not run time. Changing them means rebuilding.

---

## 2. Supabase project

### Schema

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

This applies everything in `supabase/migrations/`, including the `avatars`
storage bucket and its policies — there is nothing to click in the dashboard for
storage.

Every table has RLS enabled. `public.problems` is world-readable (that's what
lets the quiz work signed out); `profiles`, `quiz_rounds`, `quiz_answers` and
`user_tag_accuracy` are granted to `authenticated` only, and their policies
scope every row to `auth.uid()`.

### Problem data

The schema ships empty. Load the problem set once:

```bash
node --env-file-if-exists=.env scripts/import-problems.mjs
```

It upserts `temp_content/problems_formatted.csv` (gitignored — keep a copy
somewhere durable) in batches of 500. See `scripts/README.md` for how that CSV
is produced.

### Auth settings

Dashboard → **Authentication → URL Configuration**:

- **Site URL** — your deployed origin, e.g. `https://example.com`.
- **Redirect URLs** — add `https://example.com/reset-password`. Without it the
  emailed reset link bounces to the Site URL and the user lands on a page that
  says the link expired. Add `http://localhost:5173/reset-password` too if you
  want reset to work in development.

Dashboard → **Authentication → Sign In / Providers**:

- Email/password is the only method wired up. No OAuth provider is configured.
- **Confirm email** is on by default. Leave it on in production; signup then
  shows "check your inbox" instead of signing the user straight in, which the UI
  already handles. Turn it off locally if you don't want to deal with email.

### SMTP

The built-in mailer is rate-limited to roughly **2 emails per hour** and is not
usable in production — it will silently throttle confirmations and password
resets. Configure a real SMTP provider under **Authentication → Emails** before
you have real users.

---

## 3. Build

```bash
npm ci --ignore-scripts
npm run build          # tsc -b && vite build  ->  dist/
```

`--ignore-scripts` skips the `postinstall` hook, which downloads a Playwright
Chromium build (~150 MB) needed only by the local scraper. Nothing in `dist/`
uses it.

Host settings:

- Build command: `npm run build`
- Output directory: `dist`
- Node: 20 or newer

---

## 4. SPA fallback (required)

The app uses `BrowserRouter`, so `/dashboard`, `/login` and `/reset-password`
are client-side routes with no file behind them. A host that serves `dist/`
literally will 404 on a refresh or a direct link — including the one in the
password-reset email. Every path must fall back to `index.html`.

**Vercel** — `vercel.json`:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

**Netlify** — `public/_redirects`:
```
/*  /index.html  200
```

**Cloudflare Pages** — automatic for a Vite project; no config needed.

**nginx**:
```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

Assets under `/assets/` are content-hashed and safe to cache forever;
`index.html` should not be cached.

---

## 5. Post-deploy checklist

1. `/` loads and a round plays through **signed out**, ending with "sign in to
   keep your rounds" and no write to the database.
2. Sign up → the account appears under Authentication → Users, and a matching
   row appears in `profiles` (created by the `on_auth_user_created` trigger).
3. Play a round signed in → it appears on `/dashboard` with the tag breakdown.
4. Hard-refresh `/dashboard` → still signed in and no 404 (proves both session
   persistence and the SPA fallback).
5. Open `/dashboard` in a private window → redirects to `/login`.
6. Upload an avatar, reload, remove it → falls back to the generated initials.
7. Run a password reset all the way through a real inbox.

---

## Notes

- The quiz is deliberately usable without an account. Auth only gates saving,
  so don't put the quiz route behind a redirect.
- Avatars live in a **public** bucket: anyone with the URL can view one. The
  path is `<user id>/avatar.<ext>` and only that user can write it.
- This app serves Codeforces' copyrighted problem text. Keep the deployment
  personal or access-limited; don't republish the archive.
