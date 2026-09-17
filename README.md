# what's the algorithm?

A quiz on real Codeforces problems: read the statement, guess what actually
cracks it. The answer is whatever the setters tagged it with — most specific tag
wins.

React + Vite + Tailwind on the front, Supabase (Postgres, Auth, Storage) behind
it. The quiz works signed out; an account only exists so your rounds are kept.

## Running it

```bash
npm install
cp .env.example .env    # fill in VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

The database schema lives in `supabase/migrations/`; apply it with
`supabase db push` against a linked project. The problem set is loaded
separately — see below.

## Layout

| Path | What's in it |
| --- | --- |
| `src/` | The quiz app: pages, components, Supabase and auth helpers. |
| `supabase/migrations/` | Schema, RLS policies, the avatars bucket. |
| `scripts/` | Scraping and importing Codeforces problems. Local only. |
| `server/` | Server-side Supabase client used by those scripts. |

## More

- [`DEPLOYMENT.md`](DEPLOYMENT.md) — shipping it, and the Supabase settings that
  aren't in version control.
- [`scripts/README.md`](scripts/README.md) — filling the database with problems.

Problem text is Codeforces' and copyrighted. Keep this personal; don't
republish the archive.
