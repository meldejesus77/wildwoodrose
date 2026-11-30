import prisma from '@/lib/prisma';

// App ids are short slugs like "spelling-bee".
export const APP_ID = /^[a-z0-9-]{1,40}$/;

// Progress blobs are small (a few KB); refuse anything unreasonable.
export const MAX_PROGRESS_BYTES = 512 * 1024;

// The Neon database is shared with the household app, so this table is created
// additively instead of with `prisma db push` (which would try to drop the
// other app's tables). The first request creates it if the migration hasn't
// been run. It only ever creates; it never alters or drops anything.
// Queries use plain SQL so they don't depend on a regenerated Prisma client.
let tableReady: Promise<unknown> | null = null;

export function ensureProgressTable() {
  if (!tableReady) {
    tableReady = prisma
      .$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "JosefinaProgress" (
          "app" TEXT NOT NULL,
          "data" JSONB NOT NULL,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "JosefinaProgress_pkey" PRIMARY KEY ("app")
        )`,
      )
      .catch((err: unknown) => {
        tableReady = null;
        throw err;
      });
  }
  return tableReady;
}

export async function getProgress(app: string): Promise<{ data: unknown; updatedAt: Date } | null> {
  await ensureProgressTable();
  const rows = await prisma.$queryRaw<{ data: unknown; updatedAt: Date }[]>`
    SELECT "data", "updatedAt" FROM "JosefinaProgress" WHERE "app" = ${app}`;
  return rows[0] ?? null;
}

export async function saveProgress(app: string, data: object): Promise<Date> {
  await ensureProgressTable();
  const json = JSON.stringify(data);
  const rows = await prisma.$queryRaw<{ updatedAt: Date }[]>`
    INSERT INTO "JosefinaProgress" ("app", "data", "updatedAt")
    VALUES (${app}, ${json}::jsonb, NOW())
    ON CONFLICT ("app") DO UPDATE SET "data" = EXCLUDED."data", "updatedAt" = NOW()
    RETURNING "updatedAt"`;
  return rows[0].updatedAt;
}
