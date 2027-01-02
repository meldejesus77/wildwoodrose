import { notFound } from 'next/navigation'
import { Badge, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { requireDevOwner } from '@/lib/devAccess'
import prisma from '@/lib/prisma'
import { latestAnswers } from '@/lib/devVerdict'
import { getLesson } from '@/lib/lessons'
import { createSession } from '../_actions/createSession'
import { ChunkContent } from './ChunksViewer'
import LessonInteractive from './LessonInteractive'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params
  await requireDevOwner()

  let lesson
  try {
    lesson = getLesson(slug)
  } catch {
    notFound()
  }

  const sessionId = await createSession(slug)

  const [allAnswers, existingNotes] = await Promise.all([
    prisma.lessonAnswer.findMany({
      where: { sessionId },
      orderBy: { questionIndex: 'asc' },
    }),
    prisma.lessonNote.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  const existingAnswers = latestAnswers(allAnswers)
  const answeredCount = existingAnswers.length

  return (
    <Stack p="xl" gap="xl">
      <Stack gap="xs">
        <Group gap="sm" align="center">
          <Title order={2}>{lesson.meta.title}</Title>
          <Badge variant="light" color="cyan">{lesson.meta.topic}</Badge>
        </Group>
        {lesson.meta.source && (
          <Text size="sm" c="dimmed">Source: {lesson.meta.source}</Text>
        )}
      </Stack>

      {lesson.intro && (
        <Paper withBorder p="md" radius="md">
          <ChunkContent content={lesson.intro} />
        </Paper>
      )}

      <LessonInteractive
        chunks={lesson.chunks}
        existingAnswers={existingAnswers.map((a) => ({
          questionIndex: a.questionIndex,
          userAnswer: a.userAnswer,
          claudeResponse: a.claudeResponse,
        }))}
        existingNotes={existingNotes.map((n) => ({
          text: n.noteText,
          response: n.claudeResponse,
          createdAt: n.createdAt.toISOString(),
        }))}
        sessionId={sessionId}
        initialAnsweredCount={answeredCount}
      />
    </Stack>
  )
}
