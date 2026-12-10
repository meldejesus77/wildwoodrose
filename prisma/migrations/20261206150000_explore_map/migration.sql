-- CreateTable (idempotent: the API route may already have created it)
CREATE TABLE IF NOT EXISTS "ExploreMap" (
    "id" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExploreMap_pkey" PRIMARY KEY ("id")
);
