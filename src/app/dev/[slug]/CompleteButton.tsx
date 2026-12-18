'use client'

import { useState } from 'react'
import { Button } from '@mantine/core'
import { useRouter } from 'next/navigation'
import { completeSession } from '../_actions/completeSession'

type Props = {
  sessionId: string
  totalQuestions: number
  answeredCount: number
}

export default function CompleteButton({ sessionId, totalQuestions, answeredCount }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  if (totalQuestions === 0 || answeredCount < totalQuestions) return null

  async function handleComplete() {
    setLoading(true)
    await completeSession(sessionId)
    router.push('/dev')
  }

  return (
    <Button onClick={handleComplete} loading={loading} color="green" size="md">
      Complete lesson
    </Button>
  )
}
