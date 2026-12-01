/** @type {import('next').NextConfig} */
const nextConfig = {
  // Amplify SSR Lambdas don't carry env vars at runtime; inline at build time
  // so Prisma and NextAuth can read them inside the Lambda container.
  env: {
    DATABASE_URL: process.env.DATABASE_URL ?? '',
    AUTH_SECRET: process.env.AUTH_SECRET ?? '',
    NEXTAUTH_URL: process.env.NEXTAUTH_URL ?? '',
  },
};

export default nextConfig;
