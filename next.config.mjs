/** @type {import('next').NextConfig} */
const nextConfig = {
  // Amplify SSR Lambdas don't carry env vars at runtime; inline at build time
  // so Prisma and NextAuth can read them inside the Lambda container.
  env: {
    DATABASE_URL: process.env.DATABASE_URL ?? '',
    DIRECT_URL: process.env.DIRECT_URL ?? '',
    AUTH_SECRET: process.env.AUTH_SECRET ?? '',
    NEXTAUTH_URL: process.env.NEXTAUTH_URL ?? '',
    SITE_AUTH_TOKEN: process.env.SITE_AUTH_TOKEN ?? '',
    APP_URL: process.env.APP_URL ?? '',
    // Explore map (/explore/conversation): the two accounts allowed to use it, comma-separated.
    EXPLORE_EMAILS: process.env.EXPLORE_EMAILS ?? '',
    // Accounts allowed to use /dev, comma-separated. Falls back to EXPLORE_EMAILS.
    DEV_EMAILS: process.env.DEV_EMAILS ?? '',
    // Accounts allowed into household.wildwoodrose.org, comma-separated. Empty means nobody.
    HOUSEHOLD_EMAILS: process.env.HOUSEHOLD_EMAILS ?? '',
    // Never add the Claude key or the household signing key here: this block copies values into the build.
    // The server reads them from AWS Parameter Store instead (see src/lib/claude.ts and src/lib/householdAccess.ts).
  },
};

export default nextConfig;
