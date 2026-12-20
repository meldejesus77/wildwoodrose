'use server'

import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function createSession(slug: string): Promise<string> {
  console.error('[createSession] DB prefix:', process.env.DATABASE_URL?.slice(0, 65))
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const existing = await prisma.lessonSession.findFirst({
    where: { userId: session.user.id, slug, completedAt: null },
    orderBy: { startedAt: 'desc' },
  })
  if (existing) return existing.id

  const created = await prisma.lessonSession.create({
    data: { userId: session.user.id, slug },
  })
  return created.id
}
