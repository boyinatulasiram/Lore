import { ArticleCategory, ArticleStatus, EditionStatus } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { ORDERED_CATEGORIES } from '../types/content.js';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors.js';
import { createTopicFingerprint } from '../utils/crypto.js';
import { logger } from '../utils/logger.js';

export function validateEditionReadiness(
  articles: Array<{
    category: ArticleCategory;
    article: { id: string; status: ArticleStatus; title: string };
  }>
): { valid: boolean; reason?: string } {
  if (articles.length !== ORDERED_CATEGORIES.length) {
    return {
      valid: false,
      reason: `Edition must contain exactly ${ORDERED_CATEGORIES.length} articles (found ${articles.length}).`,
    };
  }

  const seenCategories = new Set<ArticleCategory>();
  const seenArticleIds = new Set<string>();

  for (const item of articles) {
    if (seenCategories.has(item.category)) {
      return { valid: false, reason: `Duplicate category detected: ${item.category}.` };
    }
    if (seenArticleIds.has(item.article.id)) {
      return { valid: false, reason: `Article "${item.article.title}" is assigned twice.` };
    }
    if (item.article.status !== ArticleStatus.APPROVED) {
      return {
        valid: false,
        reason: `Article "${item.article.title}" (${item.category}) is ${item.article.status}, not APPROVED.`,
      };
    }
    seenCategories.add(item.category);
    seenArticleIds.add(item.article.id);
  }

  for (const required of ORDERED_CATEGORIES) {
    if (!seenCategories.has(required)) {
      return { valid: false, reason: `Missing required category: ${required}.` };
    }
  }

  return { valid: true };
}

export const publishingService = {
  async publishEdition(editionId: string, adminUsername: string) {
    const published = await prisma.$transaction(async (tx) => {
      const edition = await tx.dailyEdition.findUnique({
        where: { id: editionId },
        include: {
          articles: {
            orderBy: { displayOrder: 'asc' },
            include: { article: true },
          },
        },
      });

      if (!edition) {
        throw new NotFoundError('Edition not found.');
      }

      if (edition.status === EditionStatus.PUBLISHED) {
        throw new ConflictError('This edition has already been published.');
      }

      const check = validateEditionReadiness(edition.articles);
      if (!check.valid) {
        throw new ValidationError(check.reason ?? 'Edition is not ready for publication.');
      }

      const now = new Date();

      for (const ea of edition.articles) {
        await tx.article.update({
          where: { id: ea.article.id },
          data: {
            status: ArticleStatus.PUBLISHED,
            publishedAt: now,
          },
        });

        const normalizedTopic = ea.article.title
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .trim();

        await tx.topicHistory.upsert({
          where: { articleId: ea.article.id },
          create: {
            normalizedTopic,
            originalTopic: ea.article.title,
            category: ea.category,
            articleId: ea.article.id,
            topicFingerprint:
              ea.article.topicFingerprint || createTopicFingerprint(normalizedTopic),
            tags: ea.article.tags,
            publishedAt: now,
          },
          update: {
            normalizedTopic,
            originalTopic: ea.article.title,
            publishedAt: now,
          },
        });
      }

      const updatedEdition = await tx.dailyEdition.update({
        where: { id: edition.id },
        data: {
          status: EditionStatus.PUBLISHED,
          publishedAt: now,
        },
        include: {
          articles: {
            orderBy: { displayOrder: 'asc' },
            include: { article: true },
          },
        },
      });

      return updatedEdition;
    });

    logger.info(
      {
        editionId: published.id,
        editionNumber: published.editionNumber,
        editionDate: published.editionDate.toISOString().slice(0, 10),
        adminUsername,
      },
      'Edition published atomically'
    );

    return published;
  },
};
