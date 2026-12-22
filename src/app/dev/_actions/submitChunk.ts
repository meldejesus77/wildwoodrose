'use server'

import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { askClaude } from '@/lib/claude'
import prisma from '@/lib/prisma'

type QuizInput = {
  questionIndex: number
  questionText: string
  userAnswer: string
}

type Params = {
  sessionId: string
  lessonContext: string
  answers: QuizInput[]
  noteText: string | null
}

type Result = {
  answers: { questionIndex: number; feedback: string }[]
  noteResponse: string | null
}

export async function submitChunk(params: Params): Promise<Result> {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { sessionId, lessonContext, answers, noteText } = params

  const lessonSession = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!lessonSession || lessonSession.userId !== session.user.id) {
    throw new Error('Session not found or access denied.')
  }

  const hasAnswers = answers.length > 0
  const hasNote = !!noteText?.trim()

  let feedbackMap: Record<number, string> = {}
  let noteResponse: string | null = null

  if (hasAnswers || hasNote) {
    const answerBlock = answers
      .map((a, i) => `Q${i + 1} (index ${a.questionIndex}): ${a.questionText}\nStudent: ${a.userAnswer}`)
      .join('\n\n')

    const noteBlock = hasNote ? `NOTE FROM STUDENT:\n${noteText}` : 'NOTE FROM STUDENT: none'

    const system = `You are a study tutor reviewing a student's completed lesson section.
For each quiz answer: confirm what they got right, briefly clarify any gaps. 2–4 sentences per answer.
For the note: if it's a question, answer it in 2–4 sentences. If it's not a question, return null.
Respond ONLY with valid JSON — no markdown fences, no explanation.

--- LESSON MATERIAL ---
${lessonContext}`

    const userMessage = `${answerBlock}\n\n${noteBlock}\n\nRespond with this exact JSON shape:
{
  "answers": [{ "index": <questionIndex>, "feedback": "..." }],
  "noteResponse": "..." or null
}`

    try {
      const raw = await askClaude(system, userMessage)
      // Strip markdown fences if Claude wraps anyway
      const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
      const parsed = JSON.parse(cleaned) as { answers: { index: number; feedback: string }[]; noteResponse: string | null }
      for (const a of parsed.answers) feedbackMap[a.index] = a.feedback
      noteResponse = parsed.noteResponse ?? null
    } catch (err: any) {
      console.error('[submitChunk] Claude/parse error:', err?.status, err?.message)
      // Save to DB without feedback rather than losing the student's work
    }
  }

  // Persist all answers
  if (answers.length > 0) {
    await prisma.lessonAnswer.createMany({
      data: answers.map((a) => ({
        sessionId,
        questionIndex: a.questionIndex,
        questionText: a.questionText,
        userAnswer: a.userAnswer,
        claudeResponse: feedbackMap[a.questionIndex] ?? null,
      })),
      skipDuplicates: true,
    })
  }

  // Persist note
  if (hasNote) {
    await prisma.lessonNote.create({
      data: { sessionId, noteText: noteText!.trim(), claudeResponse: noteResponse },
    })
  }

  return {
    answers: answers.map((a) => ({
      questionIndex: a.questionIndex,
      feedback: feedbackMap[a.questionIndex] ?? 'No feedback available — your answer was saved.',
    })),
    noteResponse,
  }
}
