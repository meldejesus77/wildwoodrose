import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/auth.config';

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  // Enforce protected routes.
  const protectedPrefixes = ['/spanish', '/dev'];
  if (protectedPrefixes.some((p) => pathname.startsWith(p)) && !isLoggedIn) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('callbackUrl', pathname);
    return Response.redirect(loginUrl);
  }

  // For authenticated users missing the household cookie, stamp it now so
  // navigating to household.wildwoodrose.org skips its password gate.
  if (isLoggedIn && !req.cookies.get('hh_auth')) {
    const res = NextResponse.next();
    res.cookies.set('hh_auth', process.env.SITE_AUTH_TOKEN ?? '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      domain: '.wildwoodrose.org',
      maxAge: 60 * 60 * 24 * 30,
      secure: true,
    });
    return res;
  }
});

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon\\.ico).*)'],
};
