import 'server-only' // the build fails if browser code ever imports this file
import Anthropic from '@anthropic-ai/sdk'

const MISSING_KEY = 'MISSING_KEY'

export async function askClaude(system: string, userMessage: string, maxTokens = 512): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error(MISSING_KEY)
  const client = new Anthropic({ apiKey, timeout: 25_000, maxRetries: 0 })
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: userMessage }],
  })
  return (message.content[0] as { text: string }).text
}

// A message that is safe to show on the page: never the raw error, which could hold details.
export function describeClaudeError(err: unknown): string {
  if (err instanceof Error && err.message === MISSING_KEY) {
    return 'Claude feedback is switched off right now.'
  }
  const status = (err as { status?: unknown } | null)?.status
  return typeof status === 'number'
    ? `Claude could not reply (error ${status}).`
    : 'Claude could not reply.'
}
