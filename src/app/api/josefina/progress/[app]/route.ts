import { NextResponse } from 'next/server';
import { APP_ID, MAX_PROGRESS_BYTES, getProgress, saveProgress } from '@/lib/josefina';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ app: string }> };

// Error class name only (e.g. PrismaClientInitializationError), never the message,
// so a failure can be diagnosed from the browser without exposing details.
const errorKind = (err: unknown) => (err instanceof Error ? err.constructor.name : 'Unknown');

// Open for now (no login): Jo is the only user. To require sign-in again, check
// `await auth()` from '@/lib/auth' here and return 401 when there's no session.
async function checkRequest(params: Params['params']) {
  const { app } = await params;
  if (!APP_ID.test(app)) return { error: NextResponse.json({ error: 'Unknown app' }, { status: 400 }) };
  return { app };
}

// GET /api/josefina/progress/:app -> { data, updatedAt } (data is null if nothing saved yet)
export async function GET(_req: Request, { params }: Params) {
  const checked = await checkRequest(params);
  if (checked.error) return checked.error;
  try {
    const row = await getProgress(checked.app);
    return NextResponse.json({ data: row?.data ?? null, updatedAt: row?.updatedAt ?? null });
  } catch (err) {
    console.error('josefina progress GET failed', err);
    return NextResponse.json({ error: 'Could not load progress', kind: errorKind(err) }, { status: 500 });
  }
}

// PUT /api/josefina/progress/:app with body { data: {...} } -> saves the whole blob
export async function PUT(req: Request, { params }: Params) {
  const checked = await checkRequest(params);
  if (checked.error) return checked.error;
  const text = await req.text();
  if (text.length > MAX_PROGRESS_BYTES) return NextResponse.json({ error: 'Too large' }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'Bad JSON' }, { status: 400 });
  }
  const data = (body as { data?: unknown } | null)?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return NextResponse.json({ error: 'Expected { data: {...} }' }, { status: 400 });
  }
  try {
    const updatedAt = await saveProgress(checked.app, data);
    return NextResponse.json({ ok: true, updatedAt });
  } catch (err) {
    console.error('josefina progress PUT failed', err);
    return NextResponse.json({ error: 'Could not save progress', kind: errorKind(err) }, { status: 500 });
  }
}
