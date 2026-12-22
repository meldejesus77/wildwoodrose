'use client'

import { useState } from 'react'
import { Stack, Text, Textarea, Button, Group, Badge, Paper } from '@mantine/core'
import { submitAnswer } from '../_actions/submitAnswer'

type ExistingAnswer = {
  questionIndex: number
  userAnswer: string
  claudeResponse: string | null
}

type Props = {
  questions: string[]
  existingAnswers: ExistingAnswer[]
  sessionId: string
  lessonContext: string
  questionText: string[]
  onAnswerSubmitted?: () => void
}

type AnswerState = {
  text: string
  response: string
  loading: boolean
}

export default function QuizSection({ questions, existingAnswers, sessionId, lessonContext, questionText, onAnswerSubmitted }: Props) {
  const initial: Record<number, AnswerState> = {}
  for (const a of existingAnswers) {
    initial[a.questionIndex] = { text: a.userAnswer, response: a.claudeResponse ?? '', loading: false }
  }

  const [answers, setAnswers] = useState<Record<number, AnswerState>>(initial)
  const [drafts, setDrafts] = useState<Record<number, string>>({})

  async function handleSubmit(index: number) {
    const text = drafts[index] ?? ''
    if (!text.trim()) return
    setAnswers((prev) => ({ ...prev, [index]: { text, response: '', loading: true } }))
    try {
      const response = await submitAnswer({
        sessionId,
        questionIndex: index,
        questionText: questionText[index],
        userAnswer: text,
        lessonContext,
      })
      setAnswers((prev) => ({ ...prev, [index]: { text, response, loading: false } }))
      onAnswerSubmitted?.()
    } catch (err) {
      setAnswers((prev) => ({ ...prev, [index]: { text, response: 'Error getting feedback — please try again.', loading: false } }))
    }
  }

  return (
    <Stack gap="lg">
      <Text fw={600} size="lg">Quiz</Text>
      {questions.map((q, i) => {
        const answered = !!answers[i]
        const loading = answers[i]?.loading ?? false
        return (
          <Paper key={i} p="md" withBorder radius="md">
            <Stack gap="sm">
              <Group gap="xs">
                <Text fw={500}>Q{i + 1}.</Text>
                {answered && !loading && <Badge color="green" size="sm">✓</Badge>}
              </Group>
              <Text size="sm">{q}</Text>
              <Textarea
                placeholder="Type your answer…"
                value={answered ? answers[i].text : (drafts[i] ?? '')}
                onChange={(e) => { const v = e.currentTarget.value; setDrafts((prev) => ({ ...prev, [i]: v })) }}
                disabled={answered}
                minRows={3}
                autosize
              />
              {!answered && (
                <Button
                  onClick={() => handleSubmit(i)}
                  loading={loading}
                  disabled={!(drafts[i] ?? '').trim()}
                  size="sm"
                  w="fit-content"
                >
                  Submit
                </Button>
              )}
              {answered && answers[i].response && (
                <Paper p="sm" bg="gray.0" radius="sm">
                  <Text size="sm" c="dimmed" mb={4}>Feedback</Text>
                  <Text size="sm">{answers[i].response}</Text>
                </Paper>
              )}
            </Stack>
          </Paper>
        )
      })}
    </Stack>
  )
}
