'use client'

console.log('[LessonInteractive] module initialized')

import { useState } from 'react'
import { Stack, Divider, Button, Group } from '@mantine/core'
import ChunkInteractive from './ChunkInteractive'
import NotesSection from './NotesSection'
import CompleteButton from './CompleteButton'
import { restartSession } from '../_actions/restartSession'
import type { LessonChunk } from '@/lib/lessons'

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
  chunks: LessonChunk[]
  existingAnswers: ExistingAnswer[]
  existingNotes: NoteEntry[]
  sessionId: string
  initialAnsweredCount: number
}

export default function LessonInteractive({
  chunks,
  existingAnswers,
  existingNotes,
  sessionId: initialSessionId,
  initialAnsweredCount,
}: Props) {
  console.log('[LessonInteractive] render', chunks.length, 'chunks')

  const [sessionId, setSessionId] = useState(initialSessionId)
  const [answeredCount, setAnsweredCount] = useState(initialAnsweredCount)
  const [restartKey, setRestartKey] = useState(0)
  const [chunkNotes, setChunkNotes] = useState<NoteEntry[]>([])
  const [restarting, setRestarting] = useState(false)

  const totalQuestions = chunks.reduce((n, c) => n + c.questions.length, 0)

  async function handleRestart() {
    setRestarting(true)
    try {
      const newId = await restartSession(sessionId)
      setSessionId(newId)
      setAnsweredCount(0)
      setChunkNotes([])
      setRestartKey((k) => k + 1)
    } finally {
      setRestarting(false)
    }
  }

  return (
    <Stack gap="xl">
      {chunks.map((chunk) => (
        <ChunkInteractive
          key={`${restartKey}-${chunk.index}`}
          chunk={chunk}
          sessionId={sessionId}
          existingAnswers={restartKey === 0 ? existingAnswers : []}
          onAnswersSubmitted={(n) => setAnsweredCount((prev) => prev + n)}
          onNoteSaved={(note) => setChunkNotes((prev) => [note, ...prev])}
        />
      ))}

      <Divider />

      <NotesSection
        sessionId={sessionId}
        existingNotes={restartKey === 0 ? existingNotes : []}
        chunkNotes={chunkNotes}
      />

      <Group justify="space-between">
        <Button variant="subtle" color="gray" size="sm" loading={restarting} onClick={handleRestart}>
          Restart lesson
        </Button>
        <CompleteButton sessionId={sessionId} totalQuestions={totalQuestions} answeredCount={answeredCount} />
      </Group>
    </Stack>
  )
}
