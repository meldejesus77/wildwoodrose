# wildwoodrose-web

Source for [wildwoodrose.org](https://wildwoodrose.org) — a small family dashboard hub with authenticated access to a set of internal apps.

Signed-in users land on a dashboard that links out to:

- **Household** — trip packing, lists, a shared calendar, and other family tools ([household.wildwoodrose.org](https://household.wildwoodrose.org))
- **Budget** — a Plaid-backed transaction tracker at [budget.wildwoodrose.org](https://budget.wildwoodrose.org)
- **Spanish** — an in-app verb-conjugation practice tool
- **Music** — a small flashcard/reference area
- **Josefina** — Jo's learning games at `/josefina` (first: the Spelling Bee Quest at `/josefina/spelling-bee`)

The public landing page uses a Three.js tesseract animation and a short pitch; everything past `/login` is gated.

## Stack

- Next.js 15 (App Router) + React 18 + TypeScript
- NextAuth v5 (credentials provider, bcrypt-hashed passwords)
- Prisma 6 over PostgreSQL
- Mantine 7 + Tailwind CSS
- Three.js for the landing hero
- Jest + Testing Library

## Josefina (`/josefina`)

Jo's section. Open for now, with no login (Jo is the only user). To require sign-in later, add
`/josefina` back to `protectedPrefixes` in `src/auth.config.ts` and check `auth()` in the progress API.

- `src/app/(main)/josefina/page.tsx` — her home page; one tile per game.
- `public/josefina/spelling-bee/index.html` — the Spelling Bee Quest, a self-contained page.
  `/josefina/spelling-bee` redirects to it (a rewrite to a static file 404s on Amplify).
- `public/josefina/spelling-bee/lists.js` — the word lists. **To add a new list, add one
  entry there** (instructions at the top of the file). No code or database change is needed.
- Progress is saved per app in the `JosefinaProgress` table (one JSONB row per app, e.g.
  `spelling-bee`) through `src/app/api/josefina/progress/[app]/route.ts`, and cached in the
  browser so it still works offline.

**Database note:** Neon is shared with the household app, and neither app's Prisma schema
lists the other's tables. Don't run `prisma db push` against production from either app; it
would offer to drop the other app's tables. Use `prisma migrate deploy` here. The progress API
also creates its table on first use (`CREATE TABLE IF NOT EXISTS`), so no manual step is
required.

## Local development

```bash
cp .env.example .env         # fill in DATABASE_URL, AUTH_SECRET, DB_PASSWORD
docker compose up -d db      # local Postgres
npx prisma migrate deploy
npm install
npm run dev
```

Then open http://localhost:3000.

## Deployment

`main` auto-deploys to AWS Amplify. There are no manual deploy steps.

## Tests

```bash
npm test
```
