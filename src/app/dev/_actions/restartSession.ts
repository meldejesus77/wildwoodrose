'use server'

import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function restartSession(sessionId: string, slug: string): Promise<string> {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const existing = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!existing || existing.userId !== session.user.id) {
    throw new Error('Session not found or access denied.')
  }

  // Mark old session abandoned by setting completedAt, then create a fresh one
  await prisma.lessonSession.update({
    where: { id: sessionId },
    data: { completedAt: new Date() },
  })

  const created = await prisma.lessonSession.create({
    data: { userId: session.user.id, slug },
  })

  return created.id
}
