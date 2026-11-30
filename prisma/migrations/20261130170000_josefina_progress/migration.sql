-- CreateTable (idempotent: the API route may already have created it)
CREATE TABLE IF NOT EXISTS "JosefinaProgress" (
    "app" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JosefinaProgress_pkey" PRIMARY KEY ("app")
);
