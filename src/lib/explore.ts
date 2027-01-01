import prisma from '@/lib/prisma';
import { applyPatch, type ExploreMap, type ExplorePatch, type ExplorePerson } from '@/lib/exploreMap';

// Storage for the Explore map (/explore): one row, id "main", holding the whole shared map.
// `version` goes up by one on every save, so a phone can ask "anything new since N?".
//
// The Neon database is shared with the household app, so (like JosefinaProgress) the table
// is created additively instead of with `prisma db push`, which would try to drop the other
// app's tables. The first request creates it if the migration hasn't run. It only ever
// creates; it never alters or drops anything. Queries use plain SQL so they don't depend on
// a regenerated Prisma client.
const MAP_ID = 'main';
const BACKUP_ID = 'backup-before-merge-2027-01';

let tableReady: Promise<unknown> | null = null;

export function ensureMapTable() {
  if (!tableReady) {
    tableReady = prisma
      .$executeRawUnsafe(
        `CREATE TABLE IF NOT EXISTS "ExploreMap" (
          "id" TEXT NOT NULL,
          "data" JSONB NOT NULL,
          "version" INTEGER NOT NULL DEFAULT 1,
          "updatedAt" TIMESTAMP(3) NOT NULL,
          CONSTRAINT "ExploreMap_pkey" PRIMARY KEY ("id")
        )`,
      )
      // Keeps one untouched copy of the map from before Sustain and Relate were merged. It is made
      // the first time the map is read after this deploys, and never changed after that. If it can't
      // be made, the map doesn't load, so the page can't merge anything without it.
      .then(() => prisma.$executeRaw`
        INSERT INTO "ExploreMap" ("id", "data", "version", "updatedAt")
        SELECT ${BACKUP_ID}, "data", "version", "updatedAt" FROM "ExploreMap" WHERE "id" = ${MAP_ID}
        ON CONFLICT ("id") DO NOTHING`)
      .catch((err: unknown) => {
        tableReady = null;
        throw err;
      });
  }
  return tableReady;
}

export type StoredMap = { data: ExploreMap; version: number; updatedAt: Date };

export async function getMap(): Promise<StoredMap | null> {
  await ensureMapTable();
  const rows = await prisma.$queryRaw<StoredMap[]>`
    SELECT "data", "version", "updatedAt" FROM "ExploreMap" WHERE "id" = ${MAP_ID}`;
  return rows[0] ?? null;
}

// The version number only, for the cheap "anything new?" check.
export async function getVersion(): Promise<number | null> {
  await ensureMapTable();
  const rows = await prisma.$queryRaw<{ version: number }[]>`
    SELECT "version" FROM "ExploreMap" WHERE "id" = ${MAP_ID}`;
  return rows[0]?.version ?? null;
}

// Saves a whole map. With onlyIfEmpty, does nothing when a map already exists (used when a
// phone seeds a brand-new map, so two phones seeding at once can't overwrite each other).
// Returns the new version, or null when onlyIfEmpty found an existing map.
export async function putMap(data: ExploreMap, { onlyIfEmpty = false } = {}): Promise<number | null> {
  await ensureMapTable();
  const json = JSON.stringify(data);
  const rows = onlyIfEmpty
    ? await prisma.$queryRaw<{ version: number }[]>`
        INSERT INTO "ExploreMap" ("id", "data", "version", "updatedAt")
        VALUES (${MAP_ID}, ${json}::jsonb, 1, NOW())
        ON CONFLICT ("id") DO NOTHING
        RETURNING "version"`
    : await prisma.$queryRaw<{ version: number }[]>`
        INSERT INTO "ExploreMap" ("id", "data", "version", "updatedAt")
        VALUES (${MAP_ID}, ${json}::jsonb, 1, NOW())
        ON CONFLICT ("id") DO UPDATE
          SET "data" = EXCLUDED."data", "version" = "ExploreMap"."version" + 1, "updatedAt" = NOW()
        RETURNING "version"`;
  return rows[0]?.version ?? null;
}

// Applies a patch to the stored map inside a transaction, locking the row so two saves
// arriving together are applied one after the other. Returns the new version, or null
// when there is no map yet.
export async function patchMap(patch: ExplorePatch, me: ExplorePerson): Promise<number | null> {
  await ensureMapTable();
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ data: ExploreMap }[]>`
      SELECT "data" FROM "ExploreMap" WHERE "id" = ${MAP_ID} FOR UPDATE`;
    if (!rows[0]) return null;
    const json = JSON.stringify(applyPatch(rows[0].data, patch, me, Date.now()));
    const out = await tx.$queryRaw<{ version: number }[]>`
      UPDATE "ExploreMap" SET "data" = ${json}::jsonb, "version" = "version" + 1, "updatedAt" = NOW()
      WHERE "id" = ${MAP_ID}
      RETURNING "version"`;
    return out[0].version;
  });
}
