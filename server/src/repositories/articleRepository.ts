import { ArticleCategory, ArticleStatus, EditionStatus } from '@prisma/client';
import { prisma } from '../db/prisma.js';

export const articleRepository = {
  async findPublishedBySlug(slug: string) {
    const article = await prisma.article.findFirst({
      where: {
        slug,
        status: ArticleStatus.PUBLISHED,
      },
      include: {
        editionLinks: {
          where: {
            edition: { status: EditionStatus.PUBLISHED },
          },
          include: {
            edition: {
              include: {
                articles: {
                  orderBy: { displayOrder: 'asc' },
                  include: {
                    article: {
                      select: {
                        slug: true,
                        title: true,
                        category: true,
                        status: true,
                      },
                    },
                  },
                },
              },
            },
          },
          take: 1,
        },
      },
    });

    return article;
  },

  async listPublished(params: {
    category?: ArticleCategory;
    page: number;
    limit: number;
  }) {
    const skip = (params.page - 1) * params.limit;
    const where = {
      status: ArticleStatus.PUBLISHED,
      ...(params.category ? { category: params.category } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip,
        take: params.limit,
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          summary: true,
          difficulty: true,
          estimatedReadingMinutes: true,
          tags: true,
          publishedAt: true,
        },
      }),
      prisma.article.count({ where }),
    ]);

    return { items, total };
  },

  async searchPublished(query: string, category?: ArticleCategory, page = 1, limit = 12) {
    const skip = (page - 1) * limit;
    const trimmed = query.trim();

    const where = {
      status: ArticleStatus.PUBLISHED,
      ...(category ? { category } : {}),
      OR: [
        { title: { contains: trimmed, mode: 'insensitive' as const } },
        { summary: { contains: trimmed, mode: 'insensitive' as const } },
        { tags: { has: trimmed.toLowerCase() } },
      ],
    };

    const [items, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          summary: true,
          difficulty: true,
          estimatedReadingMinutes: true,
          tags: true,
          publishedAt: true,
        },
      }),
      prisma.article.count({ where }),
    ]);

    return { items, total };
  },
};
