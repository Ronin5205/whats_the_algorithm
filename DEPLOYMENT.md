# Deployment

The app is a static Vite/React bundle that talks straight to Supabase from the
browser. There is no server of our own to run — hosting is "upload `dist/`" —
so most of the work here is Supabase configuration.

The `scripts/` and `server/` directories are **not** part of the deployment.
They are local tooling for scraping and importing problems and need the secret
key, which must never reach a browser build.

**Stack: Vercel (hosting) + Supabase (db, auth, storage).** Do the sections in
order — each one depends on the last:

1. [Environment variables](#1-environment-variables) — get your Supabase keys.
2. [Supabase project](#2-supabase-project) — push schema, load data, configure
   auth + [email](#email-smtp--templates).
3. [Build](#3-build) — point Vercel at the repo.
4. [SPA fallback](#4-spa-fallback-required) — already done (`vercel.json`),
   just confirm it's there.
5. [Post-deploy checklist](#5-post-deploy-checklist) — run through it once,
   for real, before calling it done.

---

## 1. Environment variables

Copy `.env.example` to `.env` locally; set the same `VITE_`-prefixed pair in
Vercel too: **Project → Settings → Environment Variables** → add
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the
**Production** (and Preview, if you want previews to work against the same
project) environment. Do not add `SUPABASE_SECRET_KEY` here — Vercel's build
output is the static `dist/` bundle shipped to browsers, so anything without
the `VITE_` prefix is simply unused at build time, but keeping secrets out of
a browser-deploy's env vars is good hygiene regardless.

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

- **Site URL** — your deployed origin, e.g. `https://example.com`, with **no
  trailing slash**. Every link in `supabase/templates/` is built from it
  (`{{ .SiteURL }}/auth/confirm?...`), so a trailing slash produces a `//auth/confirm`
  that 404s.
- **Redirect URLs** — add `https://example.com/reset-password`. Without it the
  emailed reset link bounces to the Site URL and the user lands on a page that
  says the link expired. Add `http://localhost:5173/reset-password` too if you
  want reset to work in development.

The templates deliberately point at **our own domain**, not at the Supabase
project's `/auth/v1/verify` endpoint: a link whose host doesn't match the
sending domain is what gets the mail spam-foldered. `/auth/confirm`
(`src/pages/AuthConfirm.tsx`) redeems the `token_hash` with `verifyOtp` and then
forwards to the link's `next` path. The two halves must stay in step — if you
add a template, give it a `type` the page's `OTP_TYPES` list accepts.

Dashboard → **Authentication → Sign In / Providers**:

- Email/password is the only method wired up. No OAuth provider is configured.
- **Confirm email** is on by default. Leave it on in production; signup then
  shows "check your inbox" instead of signing the user straight in, which the UI
  already handles. Turn it off locally if you don't want to deal with email.

### Email (SMTP + templates)

The built-in mailer is rate-limited to roughly **2 emails per hour**, sends
from a shared Supabase address, and uses Supabase's default template. None of
that is usable in production — configure this before you have real users.

This repo already has branded templates in `supabase/templates/` and a wired-up
`[auth.email]` block in `supabase/config.toml` (`supabase/config.toml:219`), but
**that file only applies to the local CLI stack** (`supabase start`). Your
hosted project reads its email config from the dashboard, not from
`config.toml`. So you need to repeat the SMTP setup there, and copy the
template HTML in by hand (or push it with the Management API — see step 4).

**Step 1 — Pick an SMTP provider and verify your domain.**

Any transactional-email provider works (Resend, Postmark, AWS SES,
SendGrid, Brevo...). Pick one, add your sending domain, and add the DNS
records it gives you (SPF `TXT`, DKIM `CNAME`/`TXT`, and ideally DMARC) at
your domain registrar. Wait for the provider to show the domain as
**verified** — sending from an unverified domain gets you spam-foldered or
bounced. This step is the one that actually takes time (DNS propagation can
be minutes to a few hours); do it first.

**Step 2 — Get SMTP credentials from the provider.**

You need: host, port (587 is standard), username, password, and the "from"
address you'll send as (e.g. `noreply@yourdomain.com`). Save these somewhere —
you'll paste them into the dashboard in step 3, and put them in `.env` for
local dev (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` — see `.env.example`).

**Step 3 — Turn on custom SMTP in the dashboard.**

Dashboard → **Authentication → Sign In / Providers → SMTP Settings** (also
reachable from **Authentication → Emails**):

1. Toggle **Enable Custom SMTP** on.
2. Fill in **Sender email** (the "from" address from step 2), **Sender name**
   (e.g. `what's the algorithm?`), **Host**, **Port**, **Username**,
   **Password**.
3. Save. Supabase sends a test email on save — check it arrives and doesn't
   land in spam.
4. Dashboard → **Authentication → Rate Limits** → raise **Rate limit for
   sending emails** above the default (it only exists to protect Supabase's
   shared mailer; once you're on your own SMTP you can raise it well past
   your expected signup volume, e.g. a few hundred per hour).

**Step 4 — Upload the branded templates.**

The six templates live in `supabase/templates/*.html` (confirmation,
recovery, magic_link, invite, email_change, reauthentication). For each one:

Dashboard → **Authentication → Emails → Email Templates** → pick the
template → paste the matching file's contents into the **Message body**
field (HTML) → set the **Subject** to match `supabase/config.toml`'s
`[auth.email.template.<name>]` block → **Save**.

| Template in dashboard | File | Subject |
| --- | --- | --- |
| Confirm signup | `confirmation.html` | Confirm your email |
| Reset password | `recovery.html` | Reset your password |
| Magic Link | `magic_link.html` | Your sign-in link |
| Invite user | `invite.html` | You've been invited |
| Change Email Address | `email_change.html` | Confirm your new email |
| Reauthentication | `reauthentication.html` | Confirm it's you |

Faster alternative for repeat deploys — push all six via the [Management
API](https://supabase.com/docs/reference/api/introduction) instead of
clicking through the dashboard each time:

```bash
export SUPABASE_ACCESS_TOKEN=<personal access token from dashboard/account>
export PROJECT_REF=<your-project-ref>

curl -X PATCH "https://api.supabase.com/v1/projects/$PROJECT_REF/config/auth" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d @- <<'JSON'
{
  "mailer_subjects_confirmation": "Confirm your email",
  "mailer_templates_confirmation_content": "<paste confirmation.html here>",
  "mailer_subjects_recovery": "Reset your password",
  "mailer_templates_recovery_content": "<paste recovery.html here>",
  "mailer_subjects_magic_link": "Your sign-in link",
  "mailer_templates_magic_link_content": "<paste magic_link.html here>",
  "mailer_subjects_invite": "You've been invited",
  "mailer_templates_invite_content": "<paste invite.html here>",
  "mailer_subjects_email_change": "Confirm your new email",
  "mailer_templates_email_change_content": "<paste email_change.html here>",
  "mailer_subjects_reauthentication": "Confirm it's you",
  "mailer_templates_reauthentication_content": "<paste reauthentication.html here>"
}
JSON
```

(A one-off `jq`/`node` script that reads each file from `supabase/templates/`
and builds this payload is worth writing once your team does this more than
twice.)

**Step 5 — Verify.**

1. Sign up with a real address you can check → confirmation email arrives
   from your domain, styled like the site, within a few seconds.
2. Trigger a password reset → same check.
3. Check the raw headers of one email (e.g. "Show original" in Gmail) — SPF
   and DKIM should both show `PASS`.

If email isn't arriving, check Dashboard → **Logs → Auth Logs** for the send
attempt before assuming it's a template or DNS problem — a bad SMTP
credential shows up there as an explicit error.

---

## 3. Build

```bash
npm ci --ignore-scripts
npm run build          # tsc -b && vite build  ->  dist/
```

`--ignore-scripts` skips the `postinstall` hook, which downloads a Playwright
Chromium build (~150 MB) needed only by the local scraper. Nothing in `dist/`
uses it.

Vercel project settings (**Settings → Build & Development**):

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm ci --ignore-scripts`
- Node: 20 or newer

---

## 4. SPA fallback (required)

The app uses `BrowserRouter`, so `/dashboard`, `/login` and `/reset-password`
are client-side routes with no file behind them. A host that serves `dist/`
literally will 404 on a refresh or a direct link — including the one in the
password-reset email. Every path must fall back to `index.html`.

**Vercel** — already handled: `vercel.json` at the repo root has the rewrite.
Nothing to configure in the dashboard.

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
