'use server'

import { requireDevOwner } from '@/lib/devAccess'
import prisma from '@/lib/prisma'

export async function completeSession(sessionId: string): Promise<void> {
  const user = await requireDevOwner()

  const lessonSession = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!lessonSession || lessonSession.userId !== user.id) {
    throw new Error('Session not found or access denied.')
  }

  await prisma.lessonSession.update({
    where: { id: sessionId },
    data: { completedAt: new Date() },
  })
}
