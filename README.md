# wildwoodrose-web

Source for [wildwoodrose.org](https://wildwoodrose.org) — a small family dashboard hub with authenticated access to a set of internal apps.

Signed-in users land on a dashboard that links out to:

- **Household** — trip packing, lists, a shared calendar, and other family tools ([household.wildwoodrose.org](https://household.wildwoodrose.org))
- **Budget** — a Plaid-backed transaction tracker at [budget.wildwoodrose.org](https://budget.wildwoodrose.org)
- **Spanish** — an in-app verb-conjugation practice tool
- **Music** — a small flashcard/reference area

The public landing page uses a Three.js tesseract animation and a short pitch; everything past `/login` is gated.

## Stack

- Next.js 15 (App Router) + React 18 + TypeScript
- NextAuth v5 (credentials provider, bcrypt-hashed passwords)
- Prisma 6 over PostgreSQL
- Mantine 7 + Tailwind CSS
- Three.js for the landing hero
- Jest + Testing Library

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
