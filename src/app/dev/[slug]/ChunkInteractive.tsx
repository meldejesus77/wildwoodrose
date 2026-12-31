'use client'

import { useState } from 'react'
import { Stack, Text, Textarea, Title, Button, Badge, Paper, Group, Alert, Divider } from '@mantine/core'
import { ChunkContent } from './ChunksViewer'
import { submitChunk } from '../_actions/submitChunk'
import { getFeedback } from '../_actions/getFeedback'
import { splitVerdict } from '@/lib/devVerdict'
import type { LessonChunk } from '@/lib/lessons'

type ExistingAnswer = {
  questionIndex: number
  userAnswer: string
  claudeResponse: string | null
}

const VERDICT_COLOR = { 'Got it': 'green', Partly: 'yellow', 'Not yet': 'orange' } as const

type NoteEntry = {
  text: string
  response: string | null
  createdAt: string
}

type Props = {
  chunk: LessonChunk
  sessionId: string
  existingAnswers: ExistingAnswer[]
  onAnswersSubmitted: (count: number) => void
  onNoteSaved: (note: NoteEntry) => void
}

export default function ChunkInteractive({ chunk, sessionId, existingAnswers, onAnswersSubmitted, onNoteSaved }: Props) {
  // Answers given again on this page replace the ones it loaded with
  const [retried, setRetried] = useState<Record<number, ExistingAnswer>>({})
  const [retrying, setRetrying] = useState<number | null>(null)
  const [retryDraft, setRetryDraft] = useState('')
  const [sendingRetry, setSendingRetry] = useState(false)

  const existingByIndex: Record<number, ExistingAnswer> = {}
  for (const a of existingAnswers) existingByIndex[a.questionIndex] = a
  Object.assign(existingByIndex, retried)

  const unanswered = chunk.questions.filter((q) => !existingByIndex[q.globalIndex])
  const alreadyDone = chunk.questions.filter((q) => !!existingByIndex[q.globalIndex])

  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const [feedback, setFeedback] = useState<Record<number, string>>({})
  const [submitted, setSubmitted] = useState(alreadyDone.length === chunk.questions.length)
  const [submitting, setSubmitting] = useState(false)
  const [noteDraft, setNoteDraft] = useState('')
  const [sentNotes, setSentNotes] = useState<NoteEntry[]>([])
  const [sendingNote, setSendingNote] = useState(false)
  const [askingIndex, setAskingIndex] = useState<number | null>(null)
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
        answers: [],
        noteText: noteDraft,
      })
      setError(result.error)
      recordNote(result.savedNoteText, result.noteResponse)
    } catch {
      setError('Could not reach the site — please try again.')
    } finally {
      setSendingNote(false)
    }
  }

  async function handleGetFeedback(questionIndex: number) {
    setAskingIndex(questionIndex)
    setError(null)
    try {
      const result = await getFeedback(sessionId, questionIndex)
      if (result.feedback) setFeedback((prev) => ({ ...prev, [questionIndex]: result.feedback! }))
      setError(result.error)
    } catch {
      setError('Could not reach the site — please try again.')
    } finally {
      setAskingIndex(null)
    }
  }

  async function handleRetry(questionIndex: number) {
    setSendingRetry(true)
    setError(null)
    try {
      const result = await submitChunk({
        sessionId,
        chunkIndex: chunk.index,
        answers: [{ questionIndex, userAnswer: retryDraft }],
        noteText: null,
        retry: true,
      })
      setError(result.error)
      if (!result.saved) return
      const claudeResponse = result.answers[0]?.feedback ?? null
      setRetried((prev) => ({ ...prev, [questionIndex]: { questionIndex, userAnswer: retryDraft, claudeResponse } }))
      setFeedback((prev) => {
        const next = { ...prev }
        delete next[questionIndex]
        return next
      })
      setRetrying(null)
    } catch {
      setError('Could not reach the site — please try again.')
    } finally {
      setSendingRetry(false)
    }
  }

  async function handleSubmit() {
    setSubmitting(true)
    setError(null)
    try {
      const result = await submitChunk({
        sessionId,
        chunkIndex: chunk.index,
        answers: unanswered.map((q) => ({
          questionIndex: q.globalIndex,
          userAnswer: drafts[q.globalIndex] ?? '',
        })),
        noteText: noteDraft.trim() ? noteDraft : null,
      })
      setError(result.error)
      if (!result.saved) return
      const newFeedback: Record<number, string> = {}
      for (const f of result.answers) if (f.feedback) newFeedback[f.questionIndex] = f.feedback
      setFeedback(newFeedback)
      setSubmitted(true)
      recordNote(result.savedNoteText, result.noteResponse)
      onAnswersSubmitted(unanswered.length)
    } catch {
      setError('Could not reach the site — please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Stack gap="md">
      <Title order={3} id={`chunk-${chunk.index}`}>Chunk {chunk.index}: {chunk.title}</Title>
      <ChunkContent content={chunk.content} />

      {chunk.questions.length > 0 && (
        <>
          <Divider my="xs" />
          <Stack gap="md">
            {chunk.questions.map((q) => {
              const existing = existingByIndex[q.globalIndex]
              const locked = !!existing || submitted
              const displayAnswer = existing?.userAnswer ?? (submitted ? drafts[q.globalIndex] : drafts[q.globalIndex]) ?? ''
              const { verdict, text: displayFeedback } = splitVerdict(existing?.claudeResponse ?? feedback[q.globalIndex])
              const isRetrying = retrying === q.globalIndex

              return (
                <Paper key={q.globalIndex} p="md" withBorder radius="md">
                  <Stack gap="sm">
                    <Group gap="xs">
                      <Text fw={500} size="sm">Q{q.globalIndex + 1}.</Text>
                      {verdict && !isRetrying && <Badge color={VERDICT_COLOR[verdict]} size="sm">{verdict}</Badge>}
                    </Group>
                    <Text size="sm">{q.text}</Text>
                    <Textarea
                      placeholder="Type your answer…"
                      aria-label={`Answer to question ${q.globalIndex + 1}`}
                      value={isRetrying ? retryDraft : displayAnswer}
                      onChange={(e) => {
                        const v = e.currentTarget.value
                        if (isRetrying) setRetryDraft(v)
                        else setDrafts((prev) => ({ ...prev, [q.globalIndex]: v }))
                      }}
                      disabled={isRetrying ? sendingRetry : locked}
                      minRows={3}
                      autosize
                    />
                    {locked && !isRetrying && !displayFeedback && (
                      <Group justify="space-between">
                        <Text size="sm" c="dimmed">Saved without feedback.</Text>
                        <Button
                          variant="light"
                          size="xs"
                          onClick={() => handleGetFeedback(q.globalIndex)}
                          loading={askingIndex === q.globalIndex}
                          disabled={askingIndex !== null}
                        >
                          Get feedback
                        </Button>
                      </Group>
                    )}
                    {displayFeedback && !isRetrying && (
                      <Paper p="sm" bg="gray.0" radius="sm">
                        <Text size="sm" c="dimmed" mb={4}>Feedback</Text>
                        <Text size="sm">{displayFeedback}</Text>
                      </Paper>
                    )}
                    {locked && !isRetrying && (
                      <Button
                        variant="default"
                        size="xs"
                        w="fit-content"
                        disabled={retrying !== null || askingIndex !== null}
                        onClick={() => { setRetrying(q.globalIndex); setRetryDraft('') }}
                      >
                        Answer again
                      </Button>
                    )}
                    {isRetrying && (
                      <Group gap="xs">
                        <Button size="xs" loading={sendingRetry} disabled={!retryDraft.trim()} onClick={() => handleRetry(q.globalIndex)}>
                          Submit new answer
                        </Button>
                        <Button size="xs" variant="default" disabled={sendingRetry} onClick={() => setRetrying(null)}>
                          Keep my old answer
                        </Button>
                      </Group>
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
