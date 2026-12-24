import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getMap, getVersion, patchMap, putMap } from '@/lib/explore';
import { MAX_MAP_BYTES, checkMap, checkPatch, type ExploreMap, type ExplorePatch, type ExplorePerson } from '@/lib/exploreMap';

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

// Returns the signed-in person, or the response that turns them away.
async function checkAccess(): Promise<{ denied: NextResponse } | { denied: null; me: ExplorePerson }> {
  const session = await auth();
  if (!session?.user) return { denied: NextResponse.json({ error: 'Sign in first' }, { status: 401 }) };
  const allowed = allowedEmails();
  const email = (session.user.email ?? '').toLowerCase();
  if (allowed.length && !allowed.includes(email)) {
    return { denied: NextResponse.json({ error: 'This map is private' }, { status: 403 }) };
  }
  const name = (session.user.name ?? '').trim().split(/\s+/)[0] || email.split('@')[0] || 'Someone';
  return { denied: null, me: { id: session.user.id ?? name, name } };
}

// GET /api/explore/map            -> { data, version, updatedAt, me } (data null, version 0 when there's no map yet)
// GET /api/explore/map?since=N    -> { unchanged: true, version, me } when nothing changed since version N
export async function GET(req: Request) {
  const access = await checkAccess();
  if (access.denied) return access.denied;
  const { me } = access;
  try {
    const since = new URL(req.url).searchParams.get('since');
    if (since !== null) {
      const version = await getVersion();
      if (version !== null && String(version) === since) return NextResponse.json({ unchanged: true, version, me });
    }
    const row = await getMap();
    return NextResponse.json({ data: row?.data ?? null, version: row?.version ?? 0, updatedAt: row?.updatedAt ?? null, me });
  } catch (err) {
    console.error('explore map GET failed', err);
    return NextResponse.json({ error: 'Could not load the map', kind: errorKind(err) }, { status: 500 });
  }
}

// PUT /api/explore/map with one of:
//   { patch: { nodes?: { id: topic | null }, notes?: { topicId: { noteId: note | null } }, names?, seen? } }
//                     -> applies changes topic by topic and note by note
//   { seed: map }     -> saves a brand-new map, only if none exists yet (409 if one does)
//   { replace: map }  -> replaces the whole map (import)
// Responds { ok: true, version }.
export async function PUT(req: Request) {
  const access = await checkAccess();
  if (access.denied) return access.denied;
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
      const version = await patchMap(body.patch as ExplorePatch, access.me);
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
