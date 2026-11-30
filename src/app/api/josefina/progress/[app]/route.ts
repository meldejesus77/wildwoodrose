import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { APP_ID, MAX_PROGRESS_BYTES, getProgress, saveProgress } from '@/lib/josefina';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ app: string }> };

// Only signed-in family members can read or change Jo's progress.
async function checkRequest(params: Params['params']) {
  const session = await auth();
  if (!session?.user) return { error: NextResponse.json({ error: 'Not signed in' }, { status: 401 }) };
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
    return NextResponse.json({ error: 'Could not load progress' }, { status: 500 });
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
    return NextResponse.json({ error: 'Could not save progress' }, { status: 500 });
  }
}
