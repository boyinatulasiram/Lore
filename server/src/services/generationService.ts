import { ArticleCategory, ArticleStatus, EditionStatus, JobStatus } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { ORDERED_CATEGORIES } from '../types/content.js';
import { getFallbackAIProvider, getPrimaryAIProvider } from './ai/providerFactory.js';
import { AIProvider, withExponentialBackoff } from './ai/aiProvider.js';
import { dedupService, normalizeTopic } from './dedupService.js';
import { researchService } from './researchService.js';
import {
  extractJsonFromText,
  GeneratedArticlePayload,
  validateGeneratedArticle,
} from '../validators/articleSchema.js';
import { parseUtcDateString } from './editionService.js';
import { createTopicFingerprint } from '../utils/crypto.js';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const SYSTEM_PROMPT = `You are the lead curator and storyteller for LORE ("A little more knowledge, every day"), a warm, cosy, and deeply engaging daily technology & computer science journal.

Your mission is to spark genuine curiosity and excitement for learning:
- Choose topics that make a developer, student, or tech enthusiast think: "Ooh, I've always wondered how that works!" — never dry, obscure, or overly academic trivia.
- Write with warmth, clarity, and enthusiasm—like a brilliant mentor explaining a fascinating secret over morning coffee.
- Hook the reader in the very first sentence with a vivid real-world scenario, surprising contrast, or "aha!" question. Avoid robotic textbook openings like "In today's digital world..." or "X is a fundamental concept...".
- Use crisp analogies, concrete examples, and clear mental models while staying 100% technically accurate.
- Return ONLY valid JSON matching the requested schema. Never invent breaking news, company announcements, statistics, or fake URLs.`;

function buildCategoryPrompt(
  category: ArticleCategory,
  editionDateStr: string,
  recentTopics: string[]
): string {
  const avoidList =
    recentTopics.length > 0
      ? `\nAvoid repeating any of these previously covered topics:\n${recentTopics.slice(0, 30).join('\n')}\n`
      : '';

  const categoryInstructions: Record<ArticleCategory, string> = {
    BLUEPRINT: `Category: THE BLUEPRINT (System Design).
Pick an iconic, real-world engineering challenge that people recognize and love learning about (e.g., how Netflix streams video without buffering, how Uber matches drivers in real time, how WhatsApp delivers billions of messages, how Discord stores trillions of messages, how Spotify builds collaborative playlists, or how URL shorteners handle massive spikes).
Write with excitement about the clever engineering behind it!
Must include these sections in bodyMarkdown:
1. Problem statement & real-world scale context
2. Functional & Non-Functional Requirements
3. High-level architecture + a clean Mermaid flowchart diagram in content.mermaidDiagram
4. Components, database/storage choices, and scaling strategy
5. Bottlenecks & Failure Scenarios
6. Engineering Trade-Offs (explicitly use the heading "## Engineering Trade-Offs" and explain why different teams choose different approaches).`,

    CORE: `Category: THE CORE (Computer Science Fundamentals).
Pick a foundational CS concept and show why it's a superpower in real engineering (e.g., why hash tables stay O(1), how Raft consensus keeps clusters agreeing, how virtual memory tricks programs into thinking they own all RAM, how bloom filters save gigabytes, or how dynamic programming turns impossible problems instant).
Avoid dry textbook lecturing—make the "aha!" moment shine through a practical, relatable example and a clean code snippet when helpful. Include common misconceptions and key takeaways.`,

    UNDER_SURFACE: `Category: UNDER THE SURFACE (How Technology Actually Works).
Demystify something people use every single day by taking them on an exciting step-by-step journey under the hood (e.g., what happens in the 50ms after you press Enter on a URL, how Git actually stores your commits as a graph of blobs, how a browser turns HTML/CSS into pixels on your screen, how garbage collection pauses work, or how a SQL query gets compiled into an execution plan).
Walk through it step-by-step with concrete, visualizable examples.`,

    CURIOSITY: `Category: THE CURIOSITY CABINET (Lesser-Known Technical Gems).
Uncover a genuinely mind-expanding, surprising mechanism or clever trick in computing (e.g., how QR codes still scan when ripped in half using Reed-Solomon error correction, why CPUs gamble with branch prediction, how Shazam fingerprints a song in a noisy room, why 0x5f3759df (fast inverse square root) worked, or how GPS satellites account for Einstein's relativity).
Make it feel like discovering a hidden treasure in a library—not random trivia, but a real insight into clever engineering.`,

    DISPATCH: `Category: THE TECH DISPATCH (Global Technology Developments).
Cover a significant, genuinely exciting, verifiable real-world development in AI, robotics, semiconductors, space tech, cybersecurity, open-source, or scientific computing.
Tell the story of *why* this breakthrough matters to the future of technology.
Must include: what happened, when it happened, who is involved, why it is important, potential implications, and real verifiable source URLs with accurate publishedDate fields. Never fabricate announcements or URLs.`,

    RIDDLE: `Category: THE DAILY RIDDLE (Interactive Technical Challenge).
Craft a fun, clever, "wait—really?!" technical puzzle that makes the reader pause, smile, and learn something memorable (e.g., a sneaky JavaScript/Python/SQL/Rust output prediction, a subtle concurrency race condition, a networking TTL/subnet puzzle, or a clever algorithmic brainteaser).
Must include content.riddle with an engaging promptMarkdown, optional codeSnippet, 4 plausible options, the correctOptionId, and a crystal-clear, enthusiastic explanationMarkdown that gives the reader an instant "aha!" moment.`,
  };

  return `Generate one LORE article for edition date ${editionDateStr} in category ${category}.
${categoryInstructions[category]}
${avoidList}
Return a single JSON object with keys:
{
  "title": string,
  "slug": string (lowercase-kebab-case, unique),
  "category": "${category}",
  "summary": string (1-2 sentences),
  "difficulty": "Beginner" | "Intermediate" | "Advanced",
  "estimatedReadingMinutes": number (3-10),
  "tags": string[],
  "sources": [{ "title": string, "url": string, "publisher": string, "publishedDate"?: string }],
  "content": {
    "introduction": string,
    "bodyMarkdown": string,
    "mermaidDiagram"?: { "title": string, "code": string },
    "keyTakeaways": string[],
    "riddle"?: { "promptMarkdown": string, "codeSnippet"?: { "language": string, "code": string }, "options": [{ "id": string, "label": string }], "correctOptionId": string, "explanationMarkdown": string }
  }
}`;
}

async function generateWithFallback(
  systemPrompt: string,
  userPrompt: string
) {
  const primary: AIProvider = getPrimaryAIProvider();
  try {
    return await withExponentialBackoff(
      () => primary.generateStructuredContent(systemPrompt, userPrompt),
      2,
      1000
    );
  } catch (primaryErr) {
    const fallback = getFallbackAIProvider();
    if (!fallback) throw primaryErr;
    logger.warn(
      { primary: primary.name, fallback: fallback.name, err: primaryErr },
      'Primary AI provider failed; trying fallback provider'
    );
    return withExponentialBackoff(
      () => fallback.generateStructuredContent(systemPrompt, userPrompt),
      2,
      1000
    );
  }
}

export const generationService = {
  async listJobs(limit = 20) {
    const jobs = await prisma.generationJob.findMany({
      orderBy: { editionDate: 'desc' },
      take: limit,
    });
    return jobs.map((j) => ({
      ...j,
      editionDate: j.editionDate.toISOString().slice(0, 10),
    }));
  },

  async enqueueGenerationJob(editionDateStr: string) {
    const editionDate = parseUtcDateString(editionDateStr);

    const existingEdition = await prisma.dailyEdition.findUnique({
      where: { editionDate },
    });
    if (existingEdition && existingEdition.status === EditionStatus.PUBLISHED) {
      throw new ConflictError(`Edition for ${editionDateStr} is already published.`);
    }

    const existingJob = await prisma.generationJob.findUnique({
      where: {
        editionDate_jobType: {
          editionDate,
          jobType: 'DAILY_EDITION',
        },
      },
    });

    if (existingJob) {
      if (
        existingJob.status === JobStatus.PENDING ||
        existingJob.status === JobStatus.RESEARCHING ||
        existingJob.status === JobStatus.GENERATING ||
        existingJob.status === JobStatus.VALIDATING
      ) {
        throw new ConflictError(`A generation job for ${editionDateStr} is already in progress.`);
      }
      if (existingJob.status === JobStatus.AWAITING_REVIEW || existingJob.status === JobStatus.COMPLETED) {
        throw new ConflictError(`Generation for ${editionDateStr} has already completed.`);
      }
    }

    const job = await prisma.generationJob.upsert({
      where: {
        editionDate_jobType: {
          editionDate,
          jobType: 'DAILY_EDITION',
        },
      },
      create: {
        editionDate,
        jobType: 'DAILY_EDITION',
        status: JobStatus.PENDING,
        attemptCount: 0,
      },
      update: {
        status: JobStatus.PENDING,
        lastError: null,
      },
    });

    // Run asynchronously without blocking HTTP response
    setImmediate(() => {
      void this.runGenerationJob(job.id);
    });

    return {
      ...job,
      editionDate: job.editionDate.toISOString().slice(0, 10),
    };
  },

  async retryGenerationJob(jobId: string) {
    const job = await prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundError('Generation job not found.');
    }
    if (job.status !== JobStatus.FAILED) {
      throw new ValidationError(`Only FAILED jobs can be retried (current status: ${job.status}).`);
    }

    const updated = await prisma.generationJob.update({
      where: { id: jobId },
      data: {
        status: JobStatus.PENDING,
        lastError: null,
      },
    });

    setImmediate(() => {
      void this.runGenerationJob(updated.id);
    });

    return {
      ...updated,
      editionDate: updated.editionDate.toISOString().slice(0, 10),
    };
  },

  async runGenerationJob(jobId: string) {
    const startedAt = Date.now();

    // Atomic claim: only claim if PENDING
    const claimed = await prisma.generationJob.updateMany({
      where: { id: jobId, status: JobStatus.PENDING },
      data: {
        status: JobStatus.RESEARCHING,
        startedAt: new Date(),
        attemptCount: { increment: 1 },
      },
    });

    if (claimed.count === 0) {
      logger.info({ jobId }, 'Job already claimed or not in PENDING state');
      return;
    }

    const job = await prisma.generationJob.findUnique({ where: { id: jobId } });
    if (!job) return;

    const editionDateStr = job.editionDate.toISOString().slice(0, 10);

    try {
      const recentTopics = await dedupService.getRecentTopicsSummary(50);

      await prisma.generationJob.update({
        where: { id: jobId },
        data: { status: JobStatus.GENERATING },
      });

      const generatedArticles: Array<{
        category: ArticleCategory;
        displayOrder: number;
        payload: GeneratedArticlePayload;
      }> = [];

      let activeProviderName: string | undefined;
      let activeModelId: string | undefined;
      let totalTokens = 0;

      for (let i = 0; i < ORDERED_CATEGORIES.length; i++) {
        const category = ORDERED_CATEGORIES[i];
        let userPrompt = buildCategoryPrompt(category, editionDateStr, recentTopics);

        let validatedPayload: GeneratedArticlePayload | null = null;
        let lastValidationError = '';

        for (let attempt = 0; attempt < 2; attempt++) {
          const aiResult = await generateWithFallback(SYSTEM_PROMPT, userPrompt);

          activeProviderName = aiResult.provider;
          activeModelId = aiResult.modelId;
          totalTokens += aiResult.tokenUsage?.totalTokens ?? 0;

          const rawJson = extractJsonFromText(aiResult.rawText);
          const validation = validateGeneratedArticle(rawJson, category);
          if (validation.valid) {
            validatedPayload = validation.data;
            break;
          }

          lastValidationError = validation.errors.join('; ');
          logger.warn(
            { jobId, category, attempt: attempt + 1, errors: validation.errors },
            'AI output failed schema validation; retrying category once'
          );
          userPrompt = `${buildCategoryPrompt(category, editionDateStr, recentTopics)}\n\nIMPORTANT: Your previous response had validation errors: ${lastValidationError}. Make sure every required field (including content.keyTakeaways) is present inside the exact JSON structure.`;
        }

        if (!validatedPayload) {
          throw new Error(`Validation failed for ${category}: ${lastValidationError}`);
        }

        const dedup = await dedupService.checkTopic({
          title: validatedPayload.title,
          category,
          tags: validatedPayload.tags,
        });
        if (dedup.isDuplicate) {
          throw new Error(`Duplicate topic rejected for ${category}: ${dedup.reason}`);
        }

        generatedArticles.push({
          category,
          displayOrder: i + 1,
          payload: validatedPayload,
        });
      }

      await prisma.generationJob.update({
        where: { id: jobId },
        data: { status: JobStatus.VALIDATING },
      });

      // Verify sources reachability (non-blocking warning for transient network issues, strict on syntax)
      for (const item of generatedArticles) {
        const checks = await researchService.verifySources(item.payload.sources);
        const badSyntax = checks.find((c) => !c.validSyntax);
        if (badSyntax) {
          throw new Error(`Invalid source URL in ${item.category}: ${badSyntax.url}`);
        }
      }

      // Persist all 6 articles + edition atomically as IN_REVIEW
      await prisma.$transaction(async (tx) => {
        const maxEdition = await tx.dailyEdition.aggregate({
          _max: { editionNumber: true },
        });
        const nextNumber = (maxEdition._max.editionNumber ?? 0) + 1;

        // Clean up any previous failed draft edition for the same date
        const existingDraft = await tx.dailyEdition.findUnique({
          where: { editionDate: job.editionDate },
        });
        if (existingDraft && existingDraft.status !== EditionStatus.PUBLISHED) {
          await tx.dailyEdition.delete({ where: { id: existingDraft.id } });
        }

        const edition = await tx.dailyEdition.create({
          data: {
            editionDate: job.editionDate,
            editionNumber: nextNumber,
            status: EditionStatus.IN_REVIEW,
          },
        });

        for (const item of generatedArticles) {
          const normalized = normalizeTopic(item.payload.title);
          const uniqueSlug = `${item.payload.slug}-${editionDateStr}`;

          const article = await tx.article.create({
            data: {
              slug: uniqueSlug,
              title: item.payload.title,
              category: item.category,
              summary: item.payload.summary,
              content: item.payload.content as object,
              difficulty: item.payload.difficulty,
              estimatedReadingMinutes: item.payload.estimatedReadingMinutes,
              tags: item.payload.tags,
              sources: item.payload.sources as unknown as object,
              topicFingerprint: createTopicFingerprint(normalized),
              status: ArticleStatus.IN_REVIEW,
            },
          });

          await tx.editionArticle.create({
            data: {
              editionId: edition.id,
              articleId: article.id,
              category: item.category,
              displayOrder: item.displayOrder,
            },
          });
        }
      });

      await prisma.generationJob.update({
        where: { id: jobId },
        data: {
          status: JobStatus.AWAITING_REVIEW,
          aiProvider: activeProviderName,
          modelId: activeModelId,
          tokenUsage: { totalTokens },
          completedAt: new Date(),
        },
      });

      logger.info(
        {
          jobId,
          editionDate: editionDateStr,
          provider: activeProviderName,
          modelId: activeModelId,
          totalTokens,
          durationMs: Date.now() - startedAt,
        },
        'Daily edition generation completed and awaiting review'
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown generation error';
      logger.error(
        {
          jobId,
          editionDate: editionDateStr,
          durationMs: Date.now() - startedAt,
          err,
        },
        'Generation job failed'
      );

      await prisma.generationJob.update({
        where: { id: jobId },
        data: {
          status: JobStatus.FAILED,
          lastError: errorMessage,
          completedAt: new Date(),
        },
      });
    }
  },
};
