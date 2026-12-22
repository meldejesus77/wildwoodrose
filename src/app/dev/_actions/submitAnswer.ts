'use server'

import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { askClaude } from '@/lib/claude'
import prisma from '@/lib/prisma'

type Params = {
  sessionId: string
  questionIndex: number
  questionText: string
  userAnswer: string
  lessonContext: string
}

export async function submitAnswer(params: Params): Promise<string> {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { sessionId, questionIndex, questionText, userAnswer, lessonContext } = params

  const lessonSession = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!lessonSession || lessonSession.userId !== session.user.id) {
    throw new Error('Session not found or access denied.')
  }

  const system = `You are a study tutor helping a software engineer learn the Osmosis codebase.
The lesson material is below. Your job is to review the student's answer to a quiz question,
confirm what they got right, briefly clarify any gaps, and answer any follow-up questions they included.
Keep responses to 2–4 sentences. Be direct and encouraging.

--- LESSON MATERIAL ---
${lessonContext}`

  const userMessage = `Question: ${questionText}\n\nStudent answer: ${userAnswer}`

  let claudeResponse: string
  try {
    claudeResponse = await askClaude(system, userMessage)
  } catch (err: any) {
    console.error('[submitAnswer] Claude error:', err?.status, err?.message, err?.error)
    const detail = err?.status ? ` (${err.status})` : ''
    throw new Error(`Claude unavailable${detail} — please try again.`)
  }

  await prisma.lessonAnswer.create({
    data: { sessionId, questionIndex, questionText, userAnswer, claudeResponse },
  })

  return claudeResponse
}
