'use client'

import { useState } from 'react'
import { Stack, Text, Textarea, Button, Badge, Paper, Group, Alert, Divider } from '@mantine/core'
import { ChunkContent } from './ChunksViewer'
import { submitChunk } from '../_actions/submitChunk'
import type { LessonChunk, ChunkQuestion } from '@/lib/lessons'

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
  chunk: LessonChunk
  sessionId: string
  lessonContext: string
  existingAnswers: ExistingAnswer[]
  onAnswersSubmitted: (count: number) => void
  onNoteSaved: (note: NoteEntry) => void
}

export default function ChunkInteractive({ chunk, sessionId, lessonContext, existingAnswers, onAnswersSubmitted, onNoteSaved }: Props) {
  const existingByIndex: Record<number, ExistingAnswer> = {}
  for (const a of existingAnswers) existingByIndex[a.questionIndex] = a

  const unanswered = chunk.questions.filter((q) => !existingByIndex[q.globalIndex])
  const alreadyDone = chunk.questions.filter((q) => !!existingByIndex[q.globalIndex])

  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const [feedback, setFeedback] = useState<Record<number, string>>({})
  const [submitted, setSubmitted] = useState(alreadyDone.length === chunk.questions.length)
  const [submitting, setSubmitting] = useState(false)
  const [noteDraft, setNoteDraft] = useState('')
  const [sentNotes, setSentNotes] = useState<NoteEntry[]>([])
  const [sendingNote, setSendingNote] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const allFilled = unanswered.every((q) => (drafts[q.globalIndex] ?? '').trim().length > 0)
  const canSubmit = !submitted && unanswered.length > 0 && allFilled

  function recordNote(savedText: string | null, response: string | null) {
    if (!savedText) return
    const note = { text: savedText, response, createdAt: new Date().toISOString() }
    setSentNotes((prev) => [...prev, note])
    onNoteSaved(note)
    setNoteDraft('')
  }

  async function handleSendNote() {
    setSendingNote(true)
    setError(null)
    try {
      const result = await submitChunk({
        sessionId,
        chunkIndex: chunk.index,
        lessonContext,
        answers: [],
        noteText: noteDraft,
      })
      recordNote(result.savedNoteText, result.noteResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send note — please try again.')
    } finally {
      setSendingNote(false)
    }
  }

  async function handleSubmit() {
    setSubmitting(true)
    setError(null)
    try {
      const result = await submitChunk({
        sessionId,
        chunkIndex: chunk.index,
        lessonContext,
        answers: unanswered.map((q) => ({
          questionIndex: q.globalIndex,
          questionText: q.text,
          userAnswer: drafts[q.globalIndex] ?? '',
        })),
        noteText: noteDraft.trim() ? noteDraft : null,
      })
      const newFeedback: Record<number, string> = {}
      for (const f of result.answers) newFeedback[f.questionIndex] = f.feedback
      setFeedback(newFeedback)
      setSubmitted(true)
      recordNote(result.savedNoteText, result.noteResponse)
      onAnswersSubmitted(unanswered.length)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed — please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Stack gap="md">
      <ChunkContent content={chunk.content} />

      {chunk.questions.length > 0 && (
        <>
          <Divider my="xs" />
          <Stack gap="md">
            {chunk.questions.map((q) => {
              const existing = existingByIndex[q.globalIndex]
              const locked = !!existing || submitted
              const displayAnswer = existing?.userAnswer ?? (submitted ? drafts[q.globalIndex] : drafts[q.globalIndex]) ?? ''
              const displayFeedback = existing?.claudeResponse ?? feedback[q.globalIndex] ?? null

              return (
                <Paper key={q.globalIndex} p="md" withBorder radius="md">
                  <Stack gap="sm">
                    <Group gap="xs">
                      <Text fw={500} size="sm">Q{q.globalIndex + 1}.</Text>
                      {locked && displayFeedback && <Badge color="green" size="xs">✓</Badge>}
                    </Group>
                    <Text size="sm">{q.text}</Text>
                    <Textarea
                      placeholder="Type your answer…"
                      value={displayAnswer}
                      onChange={(e) => {
                        const v = e.currentTarget.value
                        setDrafts((prev) => ({ ...prev, [q.globalIndex]: v }))
                      }}
                      disabled={locked}
                      minRows={3}
                      autosize
                    />
                    {displayFeedback && (
                      <Paper p="sm" bg="gray.0" radius="sm">
                        <Text size="sm" c="dimmed" mb={4}>Feedback</Text>
                        <Text size="sm">{displayFeedback}</Text>
                      </Paper>
                    )}
                  </Stack>
                </Paper>
              )
            })}
          </Stack>
        </>
      )}

      {sentNotes.map((note) => (
        <Paper key={note.createdAt} p="md" withBorder radius="md">
          <Stack gap="xs">
            <Text size="sm" c="dimmed" fs="italic">{note.text}</Text>
            <Paper p="sm" bg="gray.0" radius="sm">
              <Text size="sm" c="dimmed" mb={4}>Claude</Text>
              <Text size="sm">{note.response ?? 'Your note was saved, but no reply was generated.'}</Text>
            </Paper>
          </Stack>
        </Paper>
      ))}

      <Textarea
        label="Notes or questions on this chunk"
        placeholder="Optional — Claude will reply"
        value={noteDraft}
        onChange={(e) => setNoteDraft(e.currentTarget.value)}
        disabled={submitting || sendingNote}
        minRows={2}
        autosize
      />

      {error && <Alert color="red" radius="sm">{error}</Alert>}

      <Group justify="flex-end">
        <Button
          variant="default"
          onClick={handleSendNote}
          loading={sendingNote}
          disabled={!noteDraft.trim() || submitting}
          size="sm"
        >
          Send note only
        </Button>
        {!submitted && unanswered.length > 0 && (
          <Button onClick={handleSubmit} loading={submitting} disabled={!canSubmit || sendingNote} size="sm">
            Submit Chunk {chunk.index}
          </Button>
        )}
      </Group>
    </Stack>
  )
}
