'use server'

import prisma from '@/lib/prisma'

export async function completeSession(sessionId: string): Promise<void> {
  await prisma.lessonSession.update({
    where: { id: sessionId },
    data: { completedAt: new Date() },
  })
}
