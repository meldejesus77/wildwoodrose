'use client'

import { useEffect } from 'react'
import { Stack, Text, Title, Button } from '@mantine/core'

export default function LessonError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[/dev/[slug] error]', error)
  }, [error])

  return (
    <Stack p="xl" gap="md">
      <Title order={3}>Something went wrong</Title>
      <Text size="sm" c="dimmed">{error.message}</Text>
      <Button onClick={reset} size="sm" w="fit-content">Try again</Button>
    </Stack>
  )
}
