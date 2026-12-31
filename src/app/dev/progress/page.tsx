import { Anchor, Group, Stack, Title, Text, Badge, Paper } from '@mantine/core'
import { requireDevOwner } from '@/lib/devAccess'
import { SEARCH_PATH, isChunkDone } from '@/lib/devPath'
import prisma from '@/lib/prisma'
import { latestAnswers, splitVerdict } from '@/lib/devVerdict'
import { getAllLessons, getLesson } from '@/lib/lessons'

export const dynamic = 'force-dynamic'

export default async function ProgressPage() {
  const user = await requireDevOwner()

  const [sessions, allNotes] = await Promise.all([
    prisma.lessonSession.findMany({
      where: { userId: user.id, answers: { some: {} } },
      include: { answers: { orderBy: [{ questionIndex: 'asc' }, { createdAt: 'asc' }] } },
      orderBy: { startedAt: 'desc' },
    }),
    prisma.lessonNote.findMany({
      where: { session: { userId: user.id } },
      include: { session: { select: { slug: true } } },
      orderBy: { createdAt: 'asc' },
    }),
  ])

  const allMetas = getAllLessons()
  const titleMap = Object.fromEntries(allMetas.map((m) => [m.slug, m.title]))

  // "Restart lesson" also closes a session, so only call it completed if every question was answered.
  const runs = sessions.map((s) => {
    const latest = latestAnswers(s.answers)
    let total = latest.length
    try { total = getLesson(s.slug).chunks.reduce((n, c) => n + c.questions.length, 0) } catch {}
    const rated = latest.map((a) => splitVerdict(a.claudeResponse).verdict)
    return {
      ...s,
      summary: [
        `Started ${s.startedAt.toLocaleDateString()}`,
        !s.completedAt ? 'in progress' : latest.length >= total ? 'completed' : 'restarted before the end',
        `${latest.length} of ${total} answered`,
        ...(rated.some(Boolean) ? [`${rated.filter((v) => v === 'Got it').length} got it`] : []),
      ].join(' · '),
    }
  })

  // Newest answer per question across every run, so starting a lesson over doesn't undo a check.
  const path = SEARCH_PATH.sessions.map((session) => {
    if (!session.slug) return { ...session, chunks: (session.planned ?? []).map((title) => ({ title, href: null as string | null, done: false })) }
    const latest = latestAnswers(sessions.filter((s) => s.slug === session.slug).flatMap((s) => s.answers))
    return {
      ...session,
      chunks: getLesson(session.slug).chunks.map((c) => ({
        title: c.title,
        href: `/dev/${session.slug}#chunk-${c.index}` as string | null,
        done: isChunkDone(c, latest),
      })),
    }
  })
  const needed = path.filter((s) => !s.extra).flatMap((s) => s.chunks)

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
      <Group justify="space-between">
        <Title order={2}>Progress</Title>
        <Anchor href="/dev" size="sm">All lessons</Anchor>
      </Group>

      <Stack gap="md">
        <Stack gap={4}>
          <Title order={3}>{SEARCH_PATH.title}</Title>
          <Text size="sm">Goal: {SEARCH_PATH.goal}</Text>
          <Text size="sm" c="dimmed">
            {needed.filter((c) => c.done).length} of {needed.length} chunks done. A chunk is checked off once you’ve answered its questions and none was rated “Not yet”.
          </Text>
        </Stack>
        {path.map((s, i) => (
          <Paper key={s.title} p="md" withBorder radius="md">
            <Group gap="xs">
              <Text fw={600}>Session {i + 1}: {s.title}</Text>
              {!s.slug && <Badge color="gray" variant="light" size="sm">Not written yet</Badge>}
              {s.extra && <Badge color="gray" variant="light" size="sm">Optional extra</Badge>}
            </Group>
            <Text size="sm" c="dimmed" mb="xs">{s.outcome}</Text>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {s.chunks.map((c) => (
                <li key={c.title} style={{ display: 'flex', gap: 8, padding: '3px 0', fontSize: '0.875rem' }}>
                  <span aria-label={c.done ? 'Done' : 'Not done'} role="img" style={{ width: 18, color: c.done ? '#2b8a3e' : '#868e96' }}>{c.done ? '✓' : '○'}</span>
                  {c.href ? <Anchor href={c.href} size="sm">{c.title}</Anchor> : <span style={{ color: '#6b7280' }}>{c.title}</span>}
                </li>
              ))}
            </ul>
          </Paper>
        ))}
      </Stack>

      <Title order={3}>Your answers</Title>

      {runs.length === 0 ? (
        <Text c="dimmed">No answers yet.</Text>
      ) : (
        /* Plain <details>: Mantine's Accordion.Item is undefined in a server page and crashes it */
        <Stack gap="sm">
          {runs.map((s) => (
            <details key={s.id} style={{ border: '1px solid #dee2e6', borderRadius: 8, padding: 12 }}>
              <summary style={{ cursor: 'pointer' }}>
                <Text span fw={500}>{titleMap[s.slug] ?? s.slug}</Text>{' '}
                <Text span size="sm" c="dimmed">{s.summary}</Text>
              </summary>
              <Stack gap="sm" mt="sm">
                {s.answers.map((a) => {
                  const { verdict, text } = splitVerdict(a.claudeResponse)
                  return (
                    <Paper key={a.id} p="sm" withBorder radius="sm">
                      <Stack gap="xs">
                        <Text size="sm" fw={500}>Q{a.questionIndex + 1}. {a.questionText}</Text>
                        <Text size="sm">Your answer: {a.userAnswer}</Text>
                        {text && <Text size="sm" c="dimmed">Feedback: {verdict ? `${verdict}. ` : ''}{text}</Text>}
                      </Stack>
                    </Paper>
                  )
                })}
              </Stack>
            </details>
          ))}
        </Stack>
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
