import type { NextAuthConfig } from 'next-auth';

// Edge-compatible config only — no bcrypt or prisma here
export const authConfig = {
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  pages: {
    signIn: '/login',
  },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const protectedPrefixes = ['/spanish', '/josefina'];
      const isOnProtectedPage = protectedPrefixes.some((p) => nextUrl.pathname.startsWith(p));
      if (isOnProtectedPage) {
        return isLoggedIn;
      }
      return true;
    },
  },
} satisfies NextAuthConfig;