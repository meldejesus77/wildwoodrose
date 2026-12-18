import { redirect } from 'next/navigation'
import { Stack, Title, Text, Table, Badge, Paper, Accordion } from '@mantine/core'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { getAllLessons } from '@/lib/lessons'

export default async function ProgressPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const [completedSessions, allNotes] = await Promise.all([
    prisma.lessonSession.findMany({
      where: { userId: session.user.id, completedAt: { not: null } },
      include: { answers: { orderBy: { questionIndex: 'asc' } } },
      orderBy: { completedAt: 'desc' },
    }),
    prisma.lessonNote.findMany({
      where: { session: { userId: session.user.id } },
      include: { session: { select: { slug: true } } },
      orderBy: { createdAt: 'asc' },
    }),
  ])

  const allMetas = getAllLessons()
  const titleMap = Object.fromEntries(allMetas.map((m) => [m.slug, m.title]))

  const openQuestions = allNotes
    .filter((n) => n.noteText.trim().endsWith('?'))
    .map((n) => ({ ...n, slug: n.session.slug, title: titleMap[n.session.slug] ?? n.session.slug }))

  const groupedQuestions = openQuestions.reduce<Record<string, typeof openQuestions>>(
    (acc, q) => {
      const key = q.slug
      if (!acc[key]) acc[key] = []
      acc[key].push(q)
      return acc
    },
    {}
  )

  return (
    <Stack p="xl" gap="xl">
      <Title order={2}>Progress</Title>

      {completedSessions.length === 0 ? (
        <Text c="dimmed">No completed lessons yet.</Text>
      ) : (
        <Accordion>
          {completedSessions.map((s) => (
            <Accordion.Item key={s.id} value={s.id}>
              <Accordion.Control>
                <Stack gap={2}>
                  <Text fw={500}>{titleMap[s.slug] ?? s.slug}</Text>
                  <Text size="xs" c="dimmed">
                    Completed {s.completedAt!.toLocaleDateString()} · {s.answers.length} answer{s.answers.length !== 1 ? 's' : ''}
                  </Text>
                </Stack>
              </Accordion.Control>
              <Accordion.Panel>
                <Stack gap="sm">
                  {s.answers.map((a) => (
                    <Paper key={a.id} p="sm" withBorder radius="sm">
                      <Stack gap="xs">
                        <Text size="sm" fw={500}>Q{a.questionIndex + 1}. {a.questionText}</Text>
                        <Text size="sm">Your answer: {a.userAnswer}</Text>
                        {a.claudeResponse && (
                          <Text size="sm" c="dimmed">Feedback: {a.claudeResponse}</Text>
                        )}
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      )}

      {Object.keys(groupedQuestions).length > 0 && (
        <Stack gap="md">
          <Title order={3}>Open Questions</Title>
          {Object.entries(groupedQuestions).map(([slug, questions]) => (
            <Stack key={slug} gap="sm">
              <Badge variant="light" color="cyan" size="sm">{titleMap[slug] ?? slug}</Badge>
              {questions.map((q) => (
                <Paper key={q.id} p="sm" withBorder radius="sm">
                  <Stack gap="xs">
                    <Text size="sm">{q.noteText}</Text>
                    {q.claudeResponse && (
                      <Text size="sm" c="dimmed">Claude: {q.claudeResponse}</Text>
                    )}
                  </Stack>
                </Paper>
              ))}
            </Stack>
          ))}
        </Stack>
      )}
    </Stack>
  )
}
