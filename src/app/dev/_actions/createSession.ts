'use server'

import { requireDevOwner } from '@/lib/devAccess'
import { getLessonSlugs } from '@/lib/lessons'
import prisma from '@/lib/prisma'

export async function createSession(slug: string): Promise<string> {
  const user = await requireDevOwner()
  if (!getLessonSlugs().includes(slug)) throw new Error('Lesson not found.')

  const existing = await prisma.lessonSession.findFirst({
    where: { userId: user.id, slug, completedAt: null },
    orderBy: { startedAt: 'desc' },
  })
  if (existing) return existing.id

  const created = await prisma.lessonSession.create({
    data: { userId: user.id, slug },
  })
  return created.id
}
