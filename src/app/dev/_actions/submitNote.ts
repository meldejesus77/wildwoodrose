'use server'

import { askClaude } from '@/lib/claude'
import prisma from '@/lib/prisma'

type Params = {
  sessionId: string
  noteText: string
  lessonContext: string
  callClaude: boolean
}

export async function submitNote(params: Params): Promise<string | null> {
  const { sessionId, noteText, lessonContext, callClaude } = params

  let claudeResponse: string | null = null

  if (callClaude) {
    const system = `You are a study tutor helping a software engineer learn.
Answer the student's follow-up question based on the lesson material below.
Keep responses to 2–4 sentences. Be direct and encouraging.

--- LESSON MATERIAL ---
${lessonContext}`

    try {
      claudeResponse = await askClaude(system, noteText)
    } catch {
      claudeResponse = null
    }
  }

  await prisma.lessonNote.create({
    data: { sessionId, noteText, claudeResponse },
  })

  return claudeResponse
}
