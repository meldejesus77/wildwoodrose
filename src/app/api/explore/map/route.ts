import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getMap, getVersion, patchMap, putMap } from '@/lib/explore';
import { MAX_MAP_BYTES, checkMap, checkPatch, type ExploreMap, type ExplorePatch } from '@/lib/exploreMap';

export const dynamic = 'force-dynamic';

// Error class name only (e.g. PrismaClientInitializationError), never the message,
// so a failure can be diagnosed from the browser without exposing details.
const errorKind = (err: unknown) => (err instanceof Error ? err.constructor.name : 'Unknown');

// The map is shared by the two people listed in EXPLORE_EMAILS (comma-separated).
// If EXPLORE_EMAILS is empty, any signed-in account can use it.
function allowedEmails() {
  return (process.env.EXPLORE_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

async function checkAccess() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const allowed = allowedEmails();
  const email = (session.user.email ?? '').toLowerCase();
  if (allowed.length && !allowed.includes(email)) {
    return NextResponse.json({ error: 'This map is private' }, { status: 403 });
  }
  return null;
}

// GET /api/explore/map            -> { data, version, updatedAt } (data null, version 0 when there's no map yet)
// GET /api/explore/map?since=N    -> { unchanged: true, version } when nothing changed since version N
export async function GET(req: Request) {
  const denied = await checkAccess();
  if (denied) return denied;
  try {
    const since = new URL(req.url).searchParams.get('since');
    if (since !== null) {
      const version = await getVersion();
      if (version !== null && String(version) === since) return NextResponse.json({ unchanged: true, version });
    }
    const row = await getMap();
    return NextResponse.json({ data: row?.data ?? null, version: row?.version ?? 0, updatedAt: row?.updatedAt ?? null });
  } catch (err) {
    console.error('explore map GET failed', err);
    return NextResponse.json({ error: 'Could not load the map', kind: errorKind(err) }, { status: 500 });
  }
}

// PUT /api/explore/map with one of:
//   { patch: { nodes: { id: topic | null }, names?: [a, b] } }  -> applies changes topic by topic
//   { seed: map }     -> saves a brand-new map, only if none exists yet (409 if one does)
//   { replace: map }  -> replaces the whole map (import)
// Responds { ok: true, version }.
export async function PUT(req: Request) {
  const denied = await checkAccess();
  if (denied) return denied;
  const text = await req.text();
  if (text.length > MAX_MAP_BYTES) return NextResponse.json({ error: 'Too large' }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'Bad JSON' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Bad request' }, { status: 400 });

  try {
    if (body.patch !== undefined) {
      const bad = checkPatch(body.patch);
      if (bad) return NextResponse.json({ error: bad }, { status: 400 });
      const version = await patchMap(body.patch as ExplorePatch);
      if (version === null) return NextResponse.json({ error: 'No map yet' }, { status: 409 });
      return NextResponse.json({ ok: true, version });
    }
    const whole = body.seed ?? body.replace;
    if (whole !== undefined) {
      const bad = checkMap(whole);
      if (bad) return NextResponse.json({ error: bad }, { status: 400 });
      const version = await putMap(whole as ExploreMap, { onlyIfEmpty: body.seed !== undefined });
      if (version === null) return NextResponse.json({ error: 'A map already exists' }, { status: 409 });
      return NextResponse.json({ ok: true, version });
    }
    return NextResponse.json({ error: 'Expected patch, seed or replace' }, { status: 400 });
  } catch (err) {
    console.error('explore map PUT failed', err);
    return NextResponse.json({ error: 'Could not save the map', kind: errorKind(err) }, { status: 500 });
  }
}
