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
  const dbUrl = process.env.DATABASE_URL ?? ''
  console.log('[/dev/slug] start', slug, '| db pooled:', dbUrl.includes('-pooler'))
  console.log('[/dev/slug] start', slug)
  const session = await auth()
  console.log('[/dev/slug] auth done, user:', session?.user?.id ?? 'none')
  if (!session?.user?.id) redirect('/login')

  let lesson
  try {
    lesson = getLesson(slug)
    console.log('[/dev/slug] lesson loaded')
  } catch {
    notFound()
  }

  let sessionId
  try {
    sessionId = await createSession(slug)
    console.log('[/dev/slug] session created:', sessionId)
  } catch (err) {
    console.error('[/dev/slug] createSession error:', err)
    throw err
  }

  let existingAnswers, existingNotes
  try {
    ;[existingAnswers, existingNotes] = await Promise.all([
      prisma.lessonAnswer.findMany({
        where: { sessionId },
        orderBy: { questionIndex: 'asc' },
      }),
      prisma.lessonNote.findMany({
        where: { sessionId },
        orderBy: { createdAt: 'desc' },
      }),
    ])
    console.log('[/dev/slug] answers/notes loaded')
  } catch (err) {
    console.error('[/dev/slug] prisma error:', err)
    throw err
  }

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
