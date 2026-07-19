import bcrypt from 'bcrypt';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { email, newPassword, adminToken } = await request.json();

    if (!email || !newPassword || !adminToken) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    if (adminToken !== process.env.ADMIN_RESET_SECRET) {
      return NextResponse.json({ message: 'Invalid reset token' }, { status: 403 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ message: 'No account found with that email' }, { status: 404 });
    }

    if (newPassword.length < 12) {
      return NextResponse.json({ message: 'Password must be at least 12 characters' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { email }, data: { hashedPassword } });

    return NextResponse.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('RESET_PASSWORD_ERROR', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
