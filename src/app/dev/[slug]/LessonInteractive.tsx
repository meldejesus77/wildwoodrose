'use client'

import { useState } from 'react'
import { Stack, Divider } from '@mantine/core'
import QuizSection from './QuizSection'
import NotesSection from './NotesSection'
import CompleteButton from './CompleteButton'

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

type Props = {
  questions: string[]
  questionText: string[]
  existingAnswers: ExistingAnswer[]
  existingNotes: NoteEntry[]
  sessionId: string
  lessonContext: string
  initialAnsweredCount: number
}

export default function LessonInteractive({
  questions,
  questionText,
  existingAnswers,
  existingNotes,
  sessionId,
  lessonContext,
  initialAnsweredCount,
}: Props) {
  const [answeredCount, setAnsweredCount] = useState(initialAnsweredCount)

  return (
    <Stack gap="xl">
      <QuizSection
        questions={questions}
        questionText={questionText}
        existingAnswers={existingAnswers}
        sessionId={sessionId}
        lessonContext={lessonContext}
        onAnswerSubmitted={() => setAnsweredCount((n) => n + 1)}
      />
      <Divider />
      <NotesSection
        sessionId={sessionId}
        lessonContext={lessonContext}
        existingNotes={existingNotes}
      />
      <CompleteButton
        sessionId={sessionId}
        totalQuestions={questions.length}
        answeredCount={answeredCount}
      />
    </Stack>
  )
}
