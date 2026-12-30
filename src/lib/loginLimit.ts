import crypto from 'crypto'
import prisma from '@/lib/prisma'

export const MAX_WRONG_PASSWORDS = 10
export const LOCK_MINUTES = 15

const PREFIX = 'login-try:'

// Counts sign-in tries in the VerificationToken table, like src/lib/resetEmailLimit.ts. The rows are
// only counters. Each try is added before the password is checked, so simultaneous guesses can't
// slip past the limit; a correct password or a password reset clears them.
export async function reserveLoginTry(userId: string, now = Date.now()): Promise<boolean> {
  const identifier = PREFIX + userId
  const token = PREFIX + crypto.randomUUID()
  await prisma.verificationToken.deleteMany({
    where: { identifier: { startsWith: PREFIX }, expires: { lte: new Date(now) } },
  })
  await prisma.verificationToken.create({
    data: { identifier, token, expires: new Date(now + LOCK_MINUTES * 60 * 1000) },
  })
  const tries = await prisma.verificationToken.count({ where: { identifier, expires: { gt: new Date(now) } } })
  if (tries <= MAX_WRONG_PASSWORDS) return true
  // Refused tries aren't kept, so guessing on doesn't make the wait longer.
  await prisma.verificationToken.deleteMany({ where: { token } })
  return false
}

export async function clearLoginTries(userId: string): Promise<void> {
  await prisma.verificationToken.deleteMany({ where: { identifier: PREFIX + userId } })
}
