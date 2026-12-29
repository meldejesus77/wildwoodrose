import 'server-only' // the build fails if browser code ever imports this file
import Anthropic from '@anthropic-ai/sdk'
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm'

// The Claude key lives encrypted in AWS Parameter Store. The server reads it when needed,
// using the role attached to the main branch in Amplify, which can read only this one item.
// Never put the key in an env var, next.config.mjs or any file: those get copied into builds.
const KEY_NAME = '/wildwoodrose/anthropic-api-key'
const KEEP_KEY_MS = 5 * 60 * 1000 // so a replaced key is picked up within 5 minutes

class KeyError extends Error {}

const ssm = new SSMClient({ region: 'us-east-1' })
let cached: { key: string; readAt: number } | null = null

async function getKey(): Promise<string> {
  if (cached && Date.now() - cached.readAt < KEEP_KEY_MS) return cached.key
  let key: string | undefined
  try {
    const result = await ssm.send(new GetParameterCommand({ Name: KEY_NAME, WithDecryption: true }))
    key = result.Parameter?.Value?.trim()
  } catch (err) {
    const name = err instanceof Error ? err.name : 'Unknown'
    if (name === 'ParameterNotFound') throw new KeyError('Claude feedback is switched off: no key has been stored yet.')
    throw new KeyError(`The site could not read its Claude key (${name}).`)
  }
  if (!key) throw new KeyError('Claude feedback is switched off: the stored key is empty.')
  cached = { key, readAt: Date.now() }
  return key
}

export async function askClaude(system: string, userMessage: string, maxTokens = 512): Promise<string> {
  const client = new Anthropic({ apiKey: await getKey(), timeout: 25_000, maxRetries: 0 })
  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: userMessage }],
    })
    return (message.content[0] as { text: string }).text
  } catch (err) {
    if ((err as { status?: number })?.status === 401) cached = null // key was replaced or deleted
    throw err
  }
}

// A message that is safe to show on the page: never the raw error, which could hold details.
export function describeClaudeError(err: unknown): string {
  if (err instanceof KeyError) return err.message
  const status = (err as { status?: unknown } | null)?.status
  return typeof status === 'number'
    ? `Claude could not reply (error ${status}).`
    : 'Claude could not reply.'
}
