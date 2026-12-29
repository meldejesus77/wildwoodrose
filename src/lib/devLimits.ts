import prisma from '@/lib/prisma'

export const MAX_TEXT_LENGTH = 4000
export const MAX_SAVES_PER_DAY = 100

// Every request to Claude saves an answer or a note, so counting them caps the daily cost.
export async function overDailyLimit(userId: string): Promise<boolean> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const where = { createdAt: { gte: since }, session: { userId } }
  const [answers, notes] = await Promise.all([
    prisma.lessonAnswer.count({ where }),
    prisma.lessonNote.count({ where }),
  ])
  return answers + notes >= MAX_SAVES_PER_DAY
}

export const DAILY_LIMIT_MESSAGE = `Daily limit reached (${MAX_SAVES_PER_DAY} answers and notes in 24 hours). Nothing was sent.`
export const TOO_LONG_MESSAGE = `Please keep each answer or note under ${MAX_TEXT_LENGTH} characters. Nothing was sent.`
