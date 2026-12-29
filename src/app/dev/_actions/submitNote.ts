'use server'

import { askClaude, describeClaudeError } from '@/lib/claude'
import { requireDevOwner } from '@/lib/devAccess'
import { DAILY_LIMIT_MESSAGE, MAX_TEXT_LENGTH, TOO_LONG_MESSAGE, overDailyLimit } from '@/lib/devLimits'
import { getLesson } from '@/lib/lessons'
import prisma from '@/lib/prisma'

type Params = { sessionId: string; noteText: string }
type Result = { saved: boolean; response: string | null; error: string | null }

const notSaved = (error: string): Result => ({ saved: false, response: null, error })

export async function submitNote({ sessionId, noteText }: Params): Promise<Result> {
  const user = await requireDevOwner()

  const lessonSession = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!lessonSession || lessonSession.userId !== user.id) return notSaved('Session not found.')

  const note = noteText.trim()
  if (!note) return notSaved('Nothing to send.')
  if (note.length > MAX_TEXT_LENGTH) return notSaved(TOO_LONG_MESSAGE)
  if (await overDailyLimit(user.id)) return notSaved(DAILY_LIMIT_MESSAGE)

  let response: string | null = null
  let error: string | null = null

  // Only questions go to Claude; other notes are just saved
  if (note.endsWith('?')) {
    const system = `You are a study tutor helping a software engineer learn.
Answer the student's follow-up question based on the lesson material below.
Keep responses to 2–4 sentences. Be direct and encouraging.

--- LESSON MATERIAL ---
${getLesson(lessonSession.slug).raw}`
    try {
      response = await askClaude(system, note)
    } catch (err) {
      console.error('[submitNote] Claude failed:', (err as { status?: number })?.status ?? 'no status')
      error = `${describeClaudeError(err)} Your note was saved.`
    }
  }

  await prisma.lessonNote.create({ data: { sessionId, noteText: note, claudeResponse: response } })
  return { saved: true, response, error }
}
