'use client'

import { Stack, Text, Textarea, Badge, Paper, Group } from '@mantine/core'

type ExistingAnswer = {
  questionIndex: number
  userAnswer: string
  claudeResponse: string | null
}

type FeedbackEntry = {
  questionIndex: number
  feedback: string
}

type Props = {
  questions: string[]
  existingAnswers: ExistingAnswer[]
  drafts: Record<number, string>
  feedback: FeedbackEntry[]
  submitted: boolean
  onDraftChange: (index: number, value: string) => void
}

export default function QuizSection({ questions, existingAnswers, drafts, feedback, submitted, onDraftChange }: Props) {
  const existingByIndex: Record<number, ExistingAnswer> = {}
  for (const a of existingAnswers) existingByIndex[a.questionIndex] = a

  const feedbackByIndex: Record<number, string> = {}
  for (const f of feedback) feedbackByIndex[f.questionIndex] = f.feedback

  return (
    <Stack gap="lg">
      <Text fw={600} size="lg">Quiz</Text>
      {questions.map((q, i) => {
        const existing = existingByIndex[i]
        const locked = !!existing || submitted
        const displayAnswer = existing?.userAnswer ?? (submitted ? drafts[i] : drafts[i]) ?? ''
        const displayFeedback = existing?.claudeResponse ?? feedbackByIndex[i] ?? null

        return (
          <Paper key={i} p="md" withBorder radius="md">
            <Stack gap="sm">
              <Group gap="xs">
                <Text fw={500}>Q{i + 1}.</Text>
                {locked && displayFeedback && <Badge color="green" size="sm">✓</Badge>}
              </Group>
              <Text size="sm">{q}</Text>
              <Textarea
                placeholder="Type your answer…"
                value={displayAnswer}
                onChange={(e) => { const v = e.currentTarget.value; onDraftChange(i, v) }}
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
  )
}
