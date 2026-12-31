export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { Badge, Card, SimpleGrid, Text, Title, Button, Group, Stack } from '@mantine/core'
import { requireDevOwner } from '@/lib/devAccess'
import prisma from '@/lib/prisma'
import { getAllLessons } from '@/lib/lessons'
import DbPrewarm from './DbPrewarm'

type LessonStatus = 'not-started' | 'in-progress' | 'complete'

export default async function DevPage() {
  const user = await requireDevOwner()

  const lessons = getAllLessons()

  const sessions = await prisma.lessonSession.findMany({
    where: { userId: user.id },
    orderBy: { startedAt: 'desc' },
  })

  const statusMap = new Map<string, LessonStatus>()
  for (const s of sessions) {
    if (!statusMap.has(s.slug)) {
      statusMap.set(s.slug, s.completedAt ? 'complete' : 'in-progress')
    }
  }

  const sessionIdMap = new Map<string, string>()
  for (const s of sessions) {
    if (!sessionIdMap.has(s.slug) && !s.completedAt) {
      sessionIdMap.set(s.slug, s.id)
    }
  }

  return (
    <Stack p="xl" gap="xl">
      <DbPrewarm />
      <Group justify="space-between">
        <Title order={2}>Dev Learning</Title>
        <Button component={Link} href="/dev/progress" variant="default" size="sm">Progress</Button>
      </Group>
      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
        {lessons.map((lesson) => {
          const status = statusMap.get(lesson.slug) ?? 'not-started'
          const statusColor = status === 'complete' ? 'green' : status === 'in-progress' ? 'yellow' : 'gray'
          const statusLabel = status === 'complete' ? 'Complete' : status === 'in-progress' ? 'In Progress' : 'Not Started'
          const buttonLabel = status === 'not-started' ? 'Start' : status === 'in-progress' ? 'Continue' : 'Start Again'

          return (
            <Card key={lesson.slug} shadow="sm" padding="lg" radius="md" withBorder>
              <Stack gap="sm">
                <Group justify="space-between" align="flex-start">
                  <Text fw={600} size="md">{lesson.title}</Text>
                  <Badge color={statusColor} size="sm">{statusLabel}</Badge>
                </Group>
                <Badge variant="light" color="cyan" size="sm">{lesson.topic}</Badge>
                <Text size="xs" c="dimmed">{lesson.chunks} chunks</Text>
                <Button
                  component={Link}
                  href={`/dev/${lesson.slug}`}
                  size="sm"
                  variant="light"
                  mt="auto"
                >
                  {buttonLabel}
                </Button>
              </Stack>
            </Card>
          )
        })}
      </SimpleGrid>
    </Stack>
  )
}
