import bcrypt from 'bcrypt';
import { NextResponse } from 'next/server';
import { clearLoginTries } from '@/lib/loginLimit';
import prisma from '@/lib/prisma';
import { readResetToken, verifyResetToken } from '@/lib/passwordReset';

export const dynamic = 'force-dynamic';

const BAD_LINK = { message: 'This reset link is invalid or has expired. Ask for a new one.' };

// POST { token, newPassword } — token comes from the emailed link (see /api/forgot-password).
export async function POST(request: Request) {
  try {
    const { token, newPassword } = await request.json();
    if (!token || !newPassword) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return NextResponse.json({ message: 'Password must be at least 8 characters' }, { status: 400 });
    }

    const t = readResetToken(token);
    if (!t) return NextResponse.json(BAD_LINK, { status: 400 });
    const user = await prisma.user.findUnique({ where: { id: t.userId } });
    if (!user || !verifyResetToken(token, user)) return NextResponse.json(BAD_LINK, { status: 400 });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: user.id }, data: { hashedPassword } });
    // The password is already changed, so a failure here must not look like a failed reset.
    await clearLoginTries(user.id).catch(() => console.error('CLEAR_LOGIN_TRIES_ERROR'));

    return NextResponse.json({ message: 'Password reset successfully', email: user.email });
  } catch (error) {
    console.error('RESET_PASSWORD_ERROR', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
