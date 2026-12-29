import { NextResponse } from 'next/server';

// Sign-ups are closed. Every account gets the pass that opens the household site
// (see src/middleware.ts), so a public sign-up form would let strangers in.
// Before reopening, limit that pass to approved accounts.
export async function POST() {
  return NextResponse.json({ message: 'Sign-ups are closed.' }, { status: 403 });
}
