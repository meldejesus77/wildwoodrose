import { notFound, redirect } from 'next/navigation'
import { Accordion, Badge, Group, Stack, Text, Title, Anchor } from '@mantine/core'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { getLesson, getLessonSlugs } from '@/lib/lessons'
import { createSession } from '../_actions/createSession'
import LessonInteractive from './LessonInteractive'

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return getLessonSlugs().map((slug) => ({ slug }))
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

      <Accordion multiple defaultValue={lesson.chunks.map((_, i) => String(i))}>
        {lesson.chunks.map((chunk, i) => (
          <Accordion.Item key={i} value={String(i)}>
            <Accordion.Control>
              <Text fw={500}>Chunk {chunk.index} — {chunk.title}</Text>
            </Accordion.Control>
            <Accordion.Panel>
              <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>{chunk.content}</Text>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>

      <LessonInteractive
        questions={lesson.questions}
        questionText={lesson.questions}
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
        lessonContext={lesson.raw}
        initialAnsweredCount={answeredCount}
      />
    </Stack>
  )
}
