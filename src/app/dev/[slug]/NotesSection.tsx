'use client'

import { useState } from 'react'
import { Stack, Text, Textarea, Button, Paper, Alert } from '@mantine/core'
import { submitNote } from '../_actions/submitNote'

type NoteEntry = {
  text: string
  response: string | null
  createdAt: string
}

type Props = {
  sessionId: string
  lessonContext: string
  existingNotes: NoteEntry[]
  chunkNotes: NoteEntry[]
}

export default function NotesSection({ sessionId, lessonContext, existingNotes, chunkNotes }: Props) {
  const [notes, setNotes] = useState<NoteEntry[]>(existingNotes)
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const allNotes = [...chunkNotes, ...notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  async function handleSave() {
    if (!draft.trim()) return
    setLoading(true)
    setError(null)
    try {
      const response = await submitNote({
        sessionId,
        noteText: draft,
        lessonContext,
        callClaude: draft.trim().endsWith('?'),
      })
      setNotes((prev) => [
        { text: draft, response, createdAt: new Date().toISOString() },
        ...prev,
      ])
      setDraft('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note — please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Stack gap="lg">
      <Text fw={600} size="lg">Notes</Text>
      <Stack gap="sm">
        <Textarea
          placeholder="Add a note or ask a question (end with ? for Claude feedback)…"
          value={draft}
          onChange={(e) => setDraft(e.currentTarget.value)}
          minRows={3}
          autosize
        />
        <Button onClick={handleSave} loading={loading} disabled={!draft.trim()} size="sm" w="fit-content">
          Save note
        </Button>
        {error && <Alert color="red" radius="sm">{error}</Alert>}
      </Stack>
      {allNotes.length > 0 && (
        <Stack gap="sm">
          {allNotes.map((note, i) => (
            <Paper key={i} p="md" withBorder radius="md">
              <Stack gap="xs">
                <Text size="xs" c="dimmed">{new Date(note.createdAt).toLocaleString()}</Text>
                <Text size="sm" c="dimmed" fs="italic">
                  {note.text.length > 120 ? note.text.slice(0, 120) + '…' : note.text}
                </Text>
                {note.response && (
                  <Paper p="sm" bg="gray.0" radius="sm">
                    <Text size="sm" c="dimmed" mb={4}>Claude</Text>
                    <Text size="sm">{note.response}</Text>
                  </Paper>
                )}
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
