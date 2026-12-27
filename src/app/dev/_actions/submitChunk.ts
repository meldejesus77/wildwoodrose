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
  chunkIndex: number
  lessonContext: string
  answers: QuizInput[]
  noteText: string | null
}

type Result = {
  answers: { questionIndex: number; feedback: string }[]
  noteResponse: string | null
  noteSummary: string | null
  savedNoteText: string | null
}

export async function submitChunk(params: Params): Promise<Result> {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { sessionId, chunkIndex, lessonContext, answers, noteText } = params

  const lessonSession = await prisma.lessonSession.findUnique({ where: { id: sessionId } })
  if (!lessonSession || lessonSession.userId !== session.user.id) {
    throw new Error('Session not found or access denied.')
  }

  const hasAnswers = answers.length > 0
  const hasNote = !!noteText?.trim()
  // Label the note so it can be told apart in the lesson-wide notes list
  const savedNoteText = hasNote ? `Chunk ${chunkIndex}: ${noteText!.trim()}` : null

  let feedbackMap: Record<number, string> = {}
  let noteResponse: string | null = null
  let noteSummary: string | null = null

  if (hasAnswers || hasNote) {
    const answerBlock = answers
      .map((a, i) => `Q${i + 1} (index ${a.questionIndex}): ${a.questionText}\nStudent: ${a.userAnswer}`)
      .join('\n\n')

    const noteBlock = hasNote ? `NOTE FROM STUDENT (about Chunk ${chunkIndex}):\n${noteText}` : 'NOTE FROM STUDENT: none'

    const system = `You are a study tutor reviewing a student's completed lesson section.
For each quiz answer: confirm what they got right, briefly clarify any gaps. 2–4 sentences per answer.
For the note: if it's a question or observation, answer it in 2–4 sentences; also write a one-sentence summary
of what the student's note was about and what you did with it (e.g. "Student asked about X — explained Y").
If there is no note, return null for both noteResponse and noteSummary.
Respond ONLY with valid JSON — no markdown fences, no explanation.

--- LESSON MATERIAL ---
${lessonContext}`

    const userMessage = `${answerBlock}\n\n${noteBlock}\n\nRespond with this exact JSON shape:
{
  "answers": [{ "index": <questionIndex>, "feedback": "..." }],
  "noteResponse": "..." or null,
  "noteSummary": "one sentence: what the note was about and what action you took" or null
}`

    try {
      const raw = await askClaude(system, userMessage, 1500)
      const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
      const parsed = JSON.parse(cleaned) as {
        answers: { index: number; feedback: string }[]
        noteResponse: string | null
        noteSummary: string | null
      }
      for (const a of parsed.answers) feedbackMap[a.index] = a.feedback
      noteResponse = parsed.noteResponse ?? null
      noteSummary = parsed.noteSummary ?? null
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
  if (savedNoteText) {
    await prisma.lessonNote.create({
      data: { sessionId, noteText: savedNoteText, claudeResponse: noteResponse },
    })
  }

  return {
    answers: answers.map((a) => ({
      questionIndex: a.questionIndex,
      feedback: feedbackMap[a.questionIndex] ?? 'No feedback available — your answer was saved.',
    })),
    noteResponse,
    noteSummary,
    savedNoteText,
  }
}
