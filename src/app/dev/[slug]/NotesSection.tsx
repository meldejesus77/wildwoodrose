'use client'

import { useState } from 'react'
import { Stack, Text, Textarea, Button, Paper, Group } from '@mantine/core'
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
}

export default function NotesSection({ sessionId, lessonContext, existingNotes }: Props) {
  const [notes, setNotes] = useState<NoteEntry[]>(existingNotes)
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSave() {
    if (!draft.trim()) return
    setLoading(true)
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
      </Stack>
      {notes.length > 0 && (
        <Stack gap="sm">
          {notes.map((note, i) => (
            <Paper key={i} p="md" withBorder radius="md">
              <Stack gap="xs">
                <Text size="xs" c="dimmed">{new Date(note.createdAt).toLocaleString()}</Text>
                <Text size="sm">{note.text}</Text>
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
