import 'server-only' // the build fails if browser code ever imports this file
import { createPrivateKey, sign, type KeyObject } from 'crypto'
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm'

// Lets one person into household.wildwoodrose.org. This site signs a small cookie naming them;
// household checks it with the matching public key, which can't create new ones.
export const HOUSEHOLD_URL = 'https://household.wildwoodrose.org'
export const HOUSEHOLD_COOKIE = 'hh_session'
export const HOUSEHOLD_SESSION_SECONDS = 12 * 60 * 60

// Sent to every wildwoodrose.org address, because household is on its own subdomain.
export const householdCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  domain: '.wildwoodrose.org',
} as const

// The private key lives encrypted in AWS Parameter Store, like the Claude key (src/lib/claude.ts).
// Never put it in an env var, next.config.mjs or any file: those get copied into builds.
const KEY_NAME = '/wildwoodrose/household-signing-key'
const KEEP_KEY_MS = 5 * 60 * 1000

const ssm = new SSMClient({ region: 'us-east-1' })
let cached: { key: KeyObject; readAt: number } | null = null

async function getSigningKey(): Promise<KeyObject> {
  if (cached && Date.now() - cached.readAt < KEEP_KEY_MS) return cached.key
  const result = await ssm.send(new GetParameterCommand({ Name: KEY_NAME, WithDecryption: true }))
  const key = createPrivateKey(result.Parameter?.Value ?? '')
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('Household signing key has the wrong type')
  cached = { key, readAt: Date.now() }
  return key
}

// HOUSEHOLD_EMAILS is comma-separated. Not set means nobody gets in. Exact match on purpose:
// see src/lib/devAccess.ts.
export function isHouseholdMember(email: string | null | undefined): email is string {
  const allowed = (process.env.HOUSEHOLD_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean)
  return !!email && allowed.includes(email)
}

// "<details>.<signature>", both base64url. Times are in seconds.
export async function createHouseholdSession(email: string, now = Date.now()): Promise<string> {
  const iat = Math.floor(now / 1000)
  const details = Buffer.from(JSON.stringify({ v: 1, email, iat, exp: iat + HOUSEHOLD_SESSION_SECONDS })).toString('base64url')
  return `${details}.${sign(null, Buffer.from(details), await getSigningKey()).toString('base64url')}`
}

// Where to go on household afterwards. Anything that isn't a household address becomes its home page.
export function householdDestination(next: string | null): string {
  try {
    const url = new URL(next || '/', HOUSEHOLD_URL)
    if (url.origin === HOUSEHOLD_URL && !url.username && !url.password) return url.href
  } catch {}
  return `${HOUSEHOLD_URL}/`
}
