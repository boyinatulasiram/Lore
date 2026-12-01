-- CreateEnum
CREATE TYPE "ArticleCategory" AS ENUM ('BLUEPRINT', 'CORE', 'UNDER_SURFACE', 'CURIOSITY', 'DISPATCH', 'RIDDLE');

-- CreateEnum
CREATE TYPE "ArticleStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED', 'REJECTED');

-- CreateEnum
CREATE TYPE "EditionStatus" AS ENUM ('GENERATING', 'IN_REVIEW', 'READY', 'PUBLISHED', 'FAILED');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('PENDING', 'RESEARCHING', 'GENERATING', 'VALIDATING', 'AWAITING_REVIEW', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "daily_editions" (
    "id" UUID NOT NULL,
    "edition_date" DATE NOT NULL,
    "edition_number" INTEGER NOT NULL,
    "status" "EditionStatus" NOT NULL DEFAULT 'GENERATING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "daily_editions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" "ArticleCategory" NOT NULL,
    "summary" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "difficulty" TEXT NOT NULL DEFAULT 'Intermediate',
    "estimated_reading_minutes" INTEGER NOT NULL DEFAULT 5,
    "tags" TEXT[],
    "sources" JSONB NOT NULL DEFAULT '[]',
    "topic_fingerprint" TEXT NOT NULL,
    "rejection_reason" TEXT,
    "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "edition_articles" (
    "id" UUID NOT NULL,
    "edition_id" UUID NOT NULL,
    "article_id" UUID NOT NULL,
    "category" "ArticleCategory" NOT NULL,
    "display_order" INTEGER NOT NULL,

    CONSTRAINT "edition_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "topic_history" (
    "id" UUID NOT NULL,
    "normalized_topic" TEXT NOT NULL,
    "original_topic" TEXT NOT NULL,
    "category" "ArticleCategory" NOT NULL,
    "article_id" UUID NOT NULL,
    "topic_fingerprint" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "topic_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "generation_jobs" (
    "id" UUID NOT NULL,
    "edition_date" DATE NOT NULL,
    "job_type" TEXT NOT NULL DEFAULT 'DAILY_EDITION',
    "status" "JobStatus" NOT NULL DEFAULT 'PENDING',
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "ai_provider" TEXT,
    "model_id" TEXT,
    "token_usage" JSONB,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "last_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "generation_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_login_at" TIMESTAMP(3),

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_editions_edition_date_key" ON "daily_editions"("edition_date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_editions_edition_number_key" ON "daily_editions"("edition_number");

-- CreateIndex
CREATE INDEX "daily_editions_status_edition_date_idx" ON "daily_editions"("status", "edition_date" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");

-- CreateIndex
CREATE INDEX "articles_category_status_idx" ON "articles"("category", "status");

-- CreateIndex
CREATE INDEX "articles_status_published_at_idx" ON "articles"("status", "published_at" DESC);

-- CreateIndex
CREATE INDEX "articles_topic_fingerprint_idx" ON "articles"("topic_fingerprint");

-- CreateIndex
CREATE INDEX "edition_articles_edition_id_display_order_idx" ON "edition_articles"("edition_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "edition_articles_edition_id_category_key" ON "edition_articles"("edition_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "edition_articles_edition_id_article_id_key" ON "edition_articles"("edition_id", "article_id");

-- CreateIndex
CREATE UNIQUE INDEX "topic_history_article_id_key" ON "topic_history"("article_id");

-- CreateIndex
CREATE INDEX "topic_history_normalized_topic_idx" ON "topic_history"("normalized_topic");

-- CreateIndex
CREATE INDEX "topic_history_topic_fingerprint_idx" ON "topic_history"("topic_fingerprint");

-- CreateIndex
CREATE INDEX "topic_history_category_published_at_idx" ON "topic_history"("category", "published_at" DESC);

-- CreateIndex
CREATE INDEX "generation_jobs_status_edition_date_idx" ON "generation_jobs"("status", "edition_date" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "generation_jobs_edition_date_job_type_key" ON "generation_jobs"("edition_date", "job_type");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_username_key" ON "admin_users"("username");

-- AddForeignKey
ALTER TABLE "edition_articles" ADD CONSTRAINT "edition_articles_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "daily_editions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "edition_articles" ADD CONSTRAINT "edition_articles_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "topic_history" ADD CONSTRAINT "topic_history_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
