import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createResetToken } from '@/lib/passwordReset';
import { mailConfigured, sendMail } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

// The same answer whether or not the email has an account, so this can't be used
// to find out who is registered.
const SENT = { message: 'If that email has an account, a reset link is on its way. Check your inbox (and spam).' };

// The link always points at the real site, never at a host taken from the request.
const appUrl = () => (process.env.APP_URL || 'https://wildwoodrose.org').replace(/\/$/, '');

export async function POST(request: Request) {
  let email = '';
  try {
    email = String((await request.json())?.email || '').trim();
  } catch {
    return NextResponse.json({ message: 'Bad request' }, { status: 400 });
  }
  if (!/^\S+@\S+$/.test(email)) return NextResponse.json({ message: 'Enter a valid email' }, { status: 400 });
  if (!mailConfigured()) {
    console.error('FORGOT_PASSWORD: SMTP_USER / SMTP_PASS are not set');
    return NextResponse.json({ message: 'Password reset email is not set up yet. Ask Mel to reset it.' }, { status: 503 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user?.hashedPassword) {
      const link = `${appUrl()}/reset-password?token=${encodeURIComponent(createResetToken(user))}`;
      const hi = user.name ? `Hi ${user.name},` : 'Hi,';
      await sendMail(
        email,
        'Reset your Wildwoodrose password',
        `${hi}\n\nUse this link to choose a new password for Wildwoodrose:\n${link}\n\nThe link works once and expires in 1 hour. If you didn't ask for this, you can ignore this email.`,
        `<p>${hi}</p><p>Use this link to choose a new password for Wildwoodrose:</p>` +
          `<p><a href="${link}" style="display:inline-block;padding:10px 18px;background:#00e5ff;color:#050505;border-radius:8px;text-decoration:none;font-weight:600">Choose a new password</a></p>` +
          `<p style="color:#666;font-size:13px">The link works once and expires in 1 hour. If you didn't ask for this, you can ignore this email.</p>`,
      );
    }
    return NextResponse.json(SENT);
  } catch (error) {
    console.error('FORGOT_PASSWORD_ERROR', error);
    return NextResponse.json({ message: 'Could not send the email. Please try again.' }, { status: 500 });
  }
}
