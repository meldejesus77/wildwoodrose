'use server'

import { askClaude, describeClaudeError } from '@/lib/claude'
import { requireDevOwner } from '@/lib/devAccess'
import { DAILY_LIMIT_MESSAGE, MAX_TEXT_LENGTH, overDailyLimit } from '@/lib/devLimits'
import { getLesson } from '@/lib/lessons'
import prisma from '@/lib/prisma'

type Result = { feedback: string | null; error: string | null }

// Asks for feedback on an answer that was saved without any.
export async function getFeedback(sessionId: string, questionIndex: number): Promise<Result> {
  const user = await requireDevOwner()

  const answer = await prisma.lessonAnswer.findFirst({
    where: { sessionId, questionIndex, session: { userId: user.id } },
    include: { session: { select: { slug: true } } },
    orderBy: { createdAt: 'desc' },
  })
  if (!answer) return { feedback: null, error: 'Answer not found.' }
  if (answer.claudeResponse) return { feedback: answer.claudeResponse, error: null }
  if (await overDailyLimit(user.id)) return { feedback: null, error: DAILY_LIMIT_MESSAGE }

  const system = `You are a study tutor reviewing a student's quiz answer.
Confirm what they got right and briefly clarify any gaps, in 2–4 plain sentences.
Start your reply with exactly one of: "Got it." if the main idea is right, even in different words;
"Partly." if an important piece is missing or wrong; "Not yet." otherwise.

--- LESSON MATERIAL ---
${getLesson(answer.session.slug).raw}`

  try {
    const feedback = await askClaude(
      system,
      `Question: ${answer.questionText}\n\nStudent: ${answer.userAnswer.slice(0, MAX_TEXT_LENGTH)}`
    )
    await prisma.lessonAnswer.update({ where: { id: answer.id }, data: { claudeResponse: feedback } })
    return { feedback, error: null }
  } catch (err) {
    console.error('[getFeedback] failed:', (err as { status?: number })?.status ?? 'no status')
    return { feedback: null, error: describeClaudeError(err) }
  }
}
