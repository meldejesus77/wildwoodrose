'use server'

import { askClaude, describeClaudeError } from '@/lib/claude'
import { requireDevOwner } from '@/lib/devAccess'
import { DAILY_LIMIT_MESSAGE, MAX_TEXT_LENGTH, TOO_LONG_MESSAGE, overDailyLimit } from '@/lib/devLimits'
import { getLesson } from '@/lib/lessons'
import { withVerdict } from '@/lib/devVerdict'
import prisma from '@/lib/prisma'

type Params = {
  sessionId: string
  chunkIndex: number
  answers: { questionIndex: number; userAnswer: string }[]
  noteText: string | null
  retry?: boolean // answering again: the earlier answer is kept, and the newest one counts
}

type Result = {
  saved: boolean
  answers: { questionIndex: number; feedback: string | null }[]
  noteResponse: string | null
  savedNoteText: string | null
  error: string | null
}

const notSaved = (error: string): Result => ({
  saved: false, answers: [], noteResponse: null, savedNoteText: null, error,
})

export async function submitChunk(params: Params): Promise<Result> {
  const user = await requireDevOwner()
  const { sessionId, chunkIndex, answers } = params

  const lessonSession = await prisma.lessonSession.findUnique({
    where: { id: sessionId },
    include: { answers: { select: { questionIndex: true } } },
  })
  if (!lessonSession || lessonSession.userId !== user.id) return notSaved('Session not found.')

  // The lesson and question text come from the server, never from the browser
  const lesson = getLesson(lessonSession.slug)
  const chunk = lesson.chunks.find((c) => c.index === chunkIndex)
  if (!chunk) return notSaved('Chunk not found.')

  const alreadyAnswered = new Set(params.retry ? [] : lessonSession.answers.map((a) => a.questionIndex))
  const toReview: { questionIndex: number; questionText: string; userAnswer: string }[] = []
  for (const a of answers) {
    const question = chunk.questions.find((q) => q.globalIndex === a.questionIndex)
    if (!question || alreadyAnswered.has(a.questionIndex)) {
      return notSaved('These questions were already answered. Refresh the page.')
    }
    alreadyAnswered.add(a.questionIndex)
    toReview.push({ questionIndex: a.questionIndex, questionText: question.text, userAnswer: String(a.userAnswer) })
  }

  const note = params.noteText?.trim() || null
  if (!toReview.length && !note) return notSaved('Nothing to send.')
  if ([...toReview.map((a) => a.userAnswer), note ?? ''].some((t) => t.length > MAX_TEXT_LENGTH)) {
    return notSaved(TOO_LONG_MESSAGE)
  }
  if (await overDailyLimit(user.id)) return notSaved(DAILY_LIMIT_MESSAGE)

  // Label the note so it can be told apart in the lesson-wide notes list
  const savedNoteText = note ? `Chunk ${chunkIndex}: ${note}` : null
  const feedback: Record<number, string> = {}
  let noteResponse: string | null = null
  let error: string | null = null

  const system = `You are a study tutor reviewing a student's completed lesson section.
For each quiz answer: give a verdict, confirm what they got right, briefly clarify any gaps. 2–4 sentences per answer.
Verdict: "Got it" if the main idea is right, even in different words; "Partly" if an important piece is missing or wrong; "Not yet" otherwise.
For the note: if there is one, answer or respond to it in 2–4 sentences. If there is no note, return null.
Respond ONLY with valid JSON — no markdown fences, no explanation.

--- LESSON MATERIAL ---
${lesson.raw}`

  const answerBlock = toReview
    .map((a) => `Question (index ${a.questionIndex}): ${a.questionText}\nStudent: ${a.userAnswer}`)
    .join('\n\n')

  const userMessage = `${answerBlock || 'QUIZ ANSWERS: none'}

NOTE FROM STUDENT (about Chunk ${chunkIndex}): ${note ?? 'none'}

Respond with this exact JSON shape:
{
  "answers": [{ "index": <question index>, "verdict": "Got it" | "Partly" | "Not yet", "feedback": "..." }],
  "noteResponse": "..." or null
}`

  try {
    const raw = await askClaude(system, userMessage, 1500)
    const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
    const parsed = JSON.parse(cleaned) as {
      answers?: { index: number; verdict?: string; feedback: string }[]
      noteResponse?: string | null
    }
    for (const a of parsed.answers ?? []) feedback[a.index] = withVerdict(a.verdict, a.feedback)
    noteResponse = note ? parsed.noteResponse ?? null : null
  } catch (err) {
    // Still save the student's work below; feedback can be requested again later
    console.error('[submitChunk] Claude failed:', (err as { status?: number })?.status ?? 'no status')
    error = `${describeClaudeError(err)} Your work was saved.`
  }

  if (toReview.length) {
    await prisma.lessonAnswer.createMany({
      data: toReview.map((a) => ({ sessionId, ...a, claudeResponse: feedback[a.questionIndex] ?? null })),
    })
  }
  if (savedNoteText) {
    await prisma.lessonNote.create({ data: { sessionId, noteText: savedNoteText, claudeResponse: noteResponse } })
  }

  return {
    saved: true,
    answers: toReview.map((a) => ({ questionIndex: a.questionIndex, feedback: feedback[a.questionIndex] ?? null })),
    noteResponse,
    savedNoteText,
    error,
  }
}
