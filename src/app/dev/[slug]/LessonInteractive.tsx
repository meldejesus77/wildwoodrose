'use client'

console.log('[LessonInteractive] module initialized')

import { useState } from 'react'
import { Stack, Divider, Button, Group, Alert } from '@mantine/core'
import QuizSection from './QuizSection'
import NotesSection from './NotesSection'
import CompleteButton from './CompleteButton'
import { submitChunk } from '../_actions/submitChunk'
import { restartSession } from '../_actions/restartSession'

type ExistingAnswer = {
  questionIndex: number
  userAnswer: string
  claudeResponse: string | null
}

type NoteEntry = {
  text: string
  response: string | null
  createdAt: string
}

type FeedbackEntry = {
  questionIndex: number
  feedback: string
}

type Props = {
  questions: string[]
  existingAnswers: ExistingAnswer[]
  existingNotes: NoteEntry[]
  sessionId: string
  slug: string
  lessonContext: string
  initialAnsweredCount: number
}

export default function LessonInteractive({
  questions,
  existingAnswers,
  existingNotes,
  sessionId: initialSessionId,
  slug,
  lessonContext,
  initialAnsweredCount,
}: Props) {
  console.log('[LessonInteractive] render', questions.length, 'questions')

  const [sessionId, setSessionId] = useState(initialSessionId)
  const [quizKey, setQuizKey] = useState(0)
  const [restarting, setRestarting] = useState(false)

  // Draft state owned here
  const [quizDrafts, setQuizDrafts] = useState<Record<number, string>>({})
  const [noteDraft, setNoteDraft] = useState('')

  // Post-submit state
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([])
  const [noteResponse, setNoteResponse] = useState<string | null>(null)
  const [noteSummary, setNoteSummary] = useState<string | null>(null)
  const [answeredCount, setAnsweredCount] = useState(initialAnsweredCount)
  const [error, setError] = useState<string | null>(null)

  // Which questions still need answering (not already in existingAnswers)
  const answeredIndexes = new Set(existingAnswers.map((a) => a.questionIndex))
  const unansweredIndexes = questions
    .map((_, i) => i)
    .filter((i) => !answeredIndexes.has(i))

  const allDraftsFilled = unansweredIndexes.every((i) => (quizDrafts[i] ?? '').trim().length > 0)
  const canSubmit = !submitted && (allDraftsFilled || noteDraft.trim().length > 0)

  async function handleSubmit() {
    setSubmitting(true)
    setError(null)
    try {
      const answersToSubmit = unansweredIndexes.map((i) => ({
        questionIndex: i,
        questionText: questions[i],
        userAnswer: quizDrafts[i] ?? '',
      })).filter((a) => a.userAnswer.trim())

      const result = await submitChunk({
        sessionId,
        lessonContext,
        answers: answersToSubmit,
        noteText: noteDraft.trim() || null,
      })

      setFeedback(result.answers)
      setNoteResponse(result.noteResponse)
      setNoteSummary(result.noteSummary)
      setSubmitted(true)
      setAnsweredCount((n) => n + answersToSubmit.length)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed — please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRestart() {
    setRestarting(true)
    try {
      const newId = await restartSession(sessionId, slug)
      setSessionId(newId)
      setAnsweredCount(0)
      setQuizDrafts({})
      setNoteDraft('')
      setFeedback([])
      setNoteResponse(null)
      setNoteSummary(null)
      setSubmitted(false)
      setQuizKey((k) => k + 1)
    } finally {
      setRestarting(false)
    }
  }

  return (
    <Stack gap="xl">
      <QuizSection
        key={quizKey}
        questions={questions}
        existingAnswers={quizKey === 0 ? existingAnswers : []}
        drafts={quizDrafts}
        feedback={feedback}
        submitted={submitted}
        onDraftChange={(i, v) => setQuizDrafts((prev) => ({ ...prev, [i]: v }))}
      />
      <Divider />
      <NotesSection
        draft={noteDraft}
        submitted={submitted}
        submittedResponse={noteResponse}
        submittedSummary={noteSummary}
        existingNotes={quizKey === 0 ? existingNotes : []}
        onDraftChange={setNoteDraft}
      />
      {error && <Alert color="red" radius="sm">{error}</Alert>}
      <Group justify="space-between">
        <Button
          variant="subtle"
          color="gray"
          size="sm"
          loading={restarting}
          onClick={handleRestart}
        >
          Restart lesson
        </Button>
        <Group gap="sm">
          {!submitted && (
            <Button
              onClick={handleSubmit}
              loading={submitting}
              disabled={!canSubmit}
            >
              Submit
            </Button>
          )}
          <CompleteButton
            sessionId={sessionId}
            totalQuestions={questions.length}
            answeredCount={answeredCount}
          />
        </Group>
      </Group>
    </Stack>
  )
}
