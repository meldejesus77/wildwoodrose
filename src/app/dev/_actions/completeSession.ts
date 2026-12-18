'use server'

import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function completeSession(sessionId: string): Promise<void> {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const lessonSession = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!lessonSession || lessonSession.userId !== session.user.id) {
    throw new Error('Session not found or access denied.')
  }

  await prisma.lessonSession.update({
    where: { id: sessionId },
    data: { completedAt: new Date() },
  })
}
