'use client'

import { Stack, Text, Textarea, Paper } from '@mantine/core'

type NoteEntry = {
  text: string
  response: string | null
  createdAt: string
}

type Props = {
  draft: string
  submitted: boolean
  submittedResponse: string | null
  existingNotes: NoteEntry[]
  onDraftChange: (value: string) => void
}

export default function NotesSection({ draft, submitted, submittedResponse, existingNotes, onDraftChange }: Props) {
  return (
    <Stack gap="lg">
      <Text fw={600} size="lg">Notes</Text>
      <Textarea
        placeholder="Add a note or question (submitted with the quiz above)…"
        value={draft}
        onChange={(e) => onDraftChange(e.currentTarget.value)}
        disabled={submitted}
        minRows={3}
        autosize
      />
      {submitted && submittedResponse && (
        <Paper p="sm" bg="gray.0" radius="sm">
          <Text size="sm" c="dimmed" mb={4}>Claude</Text>
          <Text size="sm">{submittedResponse}</Text>
        </Paper>
      )}
      {existingNotes.length > 0 && (
        <Stack gap="sm">
          {existingNotes.map((note, i) => (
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
