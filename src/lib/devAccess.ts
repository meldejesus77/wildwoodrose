import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'

// /dev is private: it calls Claude, which costs money. Only the accounts in DEV_EMAILS
// (comma-separated) get in. If DEV_EMAILS is not set, EXPLORE_EMAILS is used. If neither
// is set, nobody gets in.
function ownerEmails(): string[] {
  return (process.env.DEV_EMAILS || process.env.EXPLORE_EMAILS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

// Exact match on purpose. Accounts are case-sensitive, so if sign-ups ever reopen, ignoring
// case would let someone sign up as "Mel@..." and pass as "mel@...".
export function isDevOwner(email: string | null | undefined): boolean {
  return !!email && ownerEmails().includes(email)
}

// Use at the top of every /dev page and server action.
export async function requireDevOwner(): Promise<{ id: string }> {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')
  if (!isDevOwner(session.user.email)) redirect('/dashboard')
  return { id: session.user.id }
}
