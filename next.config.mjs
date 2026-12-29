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
    // Password reset emails (see src/lib/mailer.ts). Server-only: used in API routes.
    SMTP_HOST: process.env.SMTP_HOST ?? '',
    SMTP_PORT: process.env.SMTP_PORT ?? '',
    SMTP_USER: process.env.SMTP_USER ?? '',
    SMTP_PASS: process.env.SMTP_PASS ?? '',
    MAIL_FROM: process.env.MAIL_FROM ?? '',
    APP_URL: process.env.APP_URL ?? '',
    // Explore map (/explore/conversation): the two accounts allowed to use it, comma-separated.
    EXPLORE_EMAILS: process.env.EXPLORE_EMAILS ?? '',
    // Accounts allowed to use /dev, comma-separated. Falls back to EXPLORE_EMAILS.
    DEV_EMAILS: process.env.DEV_EMAILS ?? '',
    // Never add the Claude key here: this block copies values into the build.
    // The server reads it from AWS Parameter Store instead (see src/lib/claude.ts).
  },
};

export default nextConfig;
