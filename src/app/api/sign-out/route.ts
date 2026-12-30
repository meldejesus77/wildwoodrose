import { NextResponse } from 'next/server'
import { signOut } from '@/lib/auth'
import { HOUSEHOLD_COOKIE, HOUSEHOLD_URL, householdCookieOptions } from '@/lib/householdAccess'

export const dynamic = 'force-dynamic'

const siteUrl = () => (process.env.APP_URL || 'https://wildwoodrose.org').replace(/\/$/, '')

// Signs out of this site and household together. Both sites post a form here, because only this
// site can clear its own sign-in cookie. Other sites are refused, so they can't sign people out.
export async function POST(request: Request) {
  const origin = request.headers.get('origin') ?? ''
  const local = process.env.NODE_ENV !== 'production' && /^http:\/\/localhost:\d+$/.test(origin)
  if (!local && ![siteUrl(), 'https://wildwoodrose.org', 'https://www.wildwoodrose.org', HOUSEHOLD_URL].includes(origin)) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  }

  await signOut({ redirect: false })
  const res = NextResponse.redirect(`${local ? origin : siteUrl()}/login`, 303)
  // hh_auth is the old shared cookie; it goes away once household stops accepting it.
  // A past date, not maxAge: 0, which Next.js drops when it merges these with signOut's cookies.
  for (const name of [HOUSEHOLD_COOKIE, 'hh_auth']) res.cookies.set(name, '', { ...householdCookieOptions, expires: new Date(0) })
  return res
}
