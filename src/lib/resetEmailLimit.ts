import crypto from 'crypto';
import prisma from '@/lib/prisma';

export const MAX_PER_ACCOUNT_PER_HOUR = 3;
export const MAX_PER_DAY = 20;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const PREFIX = 'reset-email:';

// Counts reset emails in the VerificationToken table, which nothing else here uses.
// Each email gets one row that expires after 24 hours; the row is only a counter and its
// random token opens nothing. The row is added before counting, so simultaneous requests
// can't slip past the limit. If the database fails this throws, and no email is sent.
export async function reserveResetEmail(userId: string, now = Date.now()): Promise<boolean> {
  const identifier = PREFIX + userId;
  const token = PREFIX + crypto.randomUUID();
  await prisma.verificationToken.deleteMany({
    where: { identifier: { startsWith: PREFIX }, expires: { lte: new Date(now) } },
  });
  await prisma.verificationToken.create({ data: { identifier, token, expires: new Date(now + DAY) } });
  const [lastHour, lastDay] = await Promise.all([
    prisma.verificationToken.count({ where: { identifier, expires: { gt: new Date(now + DAY - HOUR) } } }),
    prisma.verificationToken.count({ where: { identifier: { startsWith: PREFIX } } }),
  ]);
  if (lastHour <= MAX_PER_ACCOUNT_PER_HOUR && lastDay <= MAX_PER_DAY) return true;
  await prisma.verificationToken.deleteMany({ where: { token } });
  return false;
}
