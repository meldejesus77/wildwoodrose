import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

// Called by LoginForm after a successful NextAuth sign-in.
// Sets hh_auth on .wildwoodrose.org so the household subdomain lets the user
// in without a second password prompt.
export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const token = process.env.SITE_AUTH_TOKEN;
  if (!token) {
    return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set('hh_auth', token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    domain: '.wildwoodrose.org',
    maxAge: 60 * 60 * 24 * 30,
    secure: true,
  });
  return res;
}
