'use server'

import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { askClaude } from '@/lib/claude'
import prisma from '@/lib/prisma'

type Params = {
  sessionId: string
  noteText: string
  lessonContext: string
  callClaude: boolean
}

export async function submitNote(params: Params): Promise<string | null> {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { sessionId, noteText, lessonContext, callClaude } = params

  const lessonSession = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!lessonSession || lessonSession.userId !== session.user.id) {
    throw new Error('Session not found or access denied.')
  }

  let claudeResponse: string | null = null

  if (callClaude) {
    const system = `You are a study tutor helping a software engineer learn.
Answer the student's follow-up question based on the lesson material below.
Keep responses to 2–4 sentences. Be direct and encouraging.

--- LESSON MATERIAL ---
${lessonContext}`

    try {
      claudeResponse = await askClaude(system, noteText)
    } catch (err: any) {
      console.error('[submitNote] Claude error:', err?.status, err?.message, err?.error)
      const detail = err?.status ? ` (${err.status})` : ''
      await prisma.lessonNote.create({ data: { sessionId, noteText, claudeResponse: null } })
      throw new Error(`Claude unavailable${detail} — your note was saved, but no response was generated.`)
    }
  }

  await prisma.lessonNote.create({
    data: { sessionId, noteText, claudeResponse },
  })

  return claudeResponse
}
