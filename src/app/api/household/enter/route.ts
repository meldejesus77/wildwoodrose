import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import {
  createHouseholdSession, HOUSEHOLD_COOKIE, HOUSEHOLD_SESSION_SECONDS,
  householdCookieOptions, householdDestination, isHouseholdMember,
} from '@/lib/householdAccess'

export const dynamic = 'force-dynamic'

const siteUrl = () => (process.env.APP_URL || 'https://wildwoodrose.org').replace(/\/$/, '')

// A plain page, not a redirect, so someone without access can't bounce between the two sites.
function page(status: number, title: string, text: string) {
  return new NextResponse(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">` +
      `<title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:20vh auto;padding:0 1.5rem;background:#050505;color:#f0f0f0">` +
      `<h1 style="font-size:1.5rem">${title}</h1><p>${text}</p>` +
      `<p><a style="color:#00e5ff" href="/dashboard">Back to your dashboard</a></p>` +
      `<form method="post" action="/api/sign-out"><button>Sign out and use another account</button></form></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  )
}

// Household sends people here when they have no valid hh_session: /api/household/enter?next=/tasks
export async function GET(request: Request) {
  const destination = householdDestination(new URL(request.url).searchParams.get('next'))

  const session = await auth()
  if (!session?.user) {
    const { pathname, search } = new URL(destination)
    const back = `/api/household/enter?next=${encodeURIComponent(pathname + search)}`
    return NextResponse.redirect(`${siteUrl()}/login?callbackUrl=${encodeURIComponent(back)}`, 307)
  }

  const { email } = session.user
  if (!isHouseholdMember(email)) {
    const res = page(403, 'No access to Household', 'Your account isn’t on the list for Household. Ask Mel to add it.')
    res.cookies.set(HOUSEHOLD_COOKIE, '', { ...householdCookieOptions, maxAge: 0 })
    return res
  }

  try {
    const value = await createHouseholdSession(email)
    const res = NextResponse.redirect(destination, 303)
    res.headers.set('Cache-Control', 'no-store')
    res.cookies.set(HOUSEHOLD_COOKIE, value, { ...householdCookieOptions, maxAge: HOUSEHOLD_SESSION_SECONDS })
    return res
  } catch (error) {
    console.error('HOUSEHOLD_ENTER_ERROR', error instanceof Error ? error.name : 'Unknown')
    return page(503, 'Household is unavailable', 'Sign-in for Household isn’t working right now. Please try again in a few minutes.')
  }
}
