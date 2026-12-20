import { notFound, redirect } from 'next/navigation'
import { Badge, Group, Stack, Text, Title } from '@mantine/core'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { getLesson } from '@/lib/lessons'
import { createSession } from '../_actions/createSession'
import ChunksViewer from './ChunksViewer'
import LessonInteractive from './LessonInteractive'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  let lesson
  try {
    lesson = getLesson(slug)
  } catch {
    notFound()
  }

  const sessionId = await createSession(slug)

  const [existingAnswers, existingNotes] = await Promise.all([
    prisma.lessonAnswer.findMany({
      where: { sessionId },
      orderBy: { questionIndex: 'asc' },
    }),
    prisma.lessonNote.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
    }),
  ])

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

      <ChunksViewer chunks={lesson.chunks} />

      <LessonInteractive
        questions={lesson.questions}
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
        slug={slug}
        lessonContext={lesson.raw}
        initialAnsweredCount={answeredCount}
      />
    </Stack>
  )
}
