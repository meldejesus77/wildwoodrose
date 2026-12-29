'use server'

import { requireDevOwner } from '@/lib/devAccess'
import prisma from '@/lib/prisma'

export async function restartSession(sessionId: string): Promise<string> {
  const user = await requireDevOwner()

  const existing = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!existing || existing.userId !== user.id) {
    throw new Error('Session not found or access denied.')
  }

  // Mark old session abandoned by setting completedAt, then create a fresh one
  await prisma.lessonSession.update({
    where: { id: sessionId },
    data: { completedAt: new Date() },
  })

  const created = await prisma.lessonSession.create({
    data: { userId: user.id, slug: existing.slug },
  })

  return created.id
}
