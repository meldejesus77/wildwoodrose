'use client'

console.log('[LessonInteractive] module initialized')

import { useState } from 'react'
import { Stack, Divider, Button, Group } from '@mantine/core'
import { useRouter } from 'next/navigation'
import QuizSection from './QuizSection'
import NotesSection from './NotesSection'
import CompleteButton from './CompleteButton'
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
  const router = useRouter()
  const [sessionId, setSessionId] = useState(initialSessionId)
  const [answeredCount, setAnsweredCount] = useState(initialAnsweredCount)
  const [quizKey, setQuizKey] = useState(0)
  const [restarting, setRestarting] = useState(false)

  async function handleRestart() {
    setRestarting(true)
    try {
      const newId = await restartSession(sessionId, slug)
      setSessionId(newId)
      setAnsweredCount(0)
      setQuizKey(k => k + 1)
    } finally {
      setRestarting(false)
    }
  }

  return (
    <Stack gap="xl">
      <QuizSection
        key={quizKey}
        questions={questions}
        questionText={questions}
        existingAnswers={quizKey === 0 ? existingAnswers : []}
        sessionId={sessionId}
        lessonContext={lessonContext}
        onAnswerSubmitted={() => setAnsweredCount((n) => n + 1)}
      />
      <Divider />
      <NotesSection
        sessionId={sessionId}
        lessonContext={lessonContext}
        existingNotes={quizKey === 0 ? existingNotes : []}
      />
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
        <CompleteButton
          sessionId={sessionId}
          totalQuestions={questions.length}
          answeredCount={answeredCount}
        />
      </Group>
    </Stack>
  )
}
