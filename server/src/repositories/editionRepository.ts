import { EditionStatus } from '@prisma/client';
import { prisma } from '../db/prisma.js';

export const editionRepository = {
  async findPublishedByDate(date: Date) {
    return prisma.dailyEdition.findFirst({
      where: {
        editionDate: date,
        status: EditionStatus.PUBLISHED,
      },
      include: {
        articles: {
          orderBy: { displayOrder: 'asc' },
          include: { article: true },
        },
      },
    });
  },

  async findLatestPublished() {
    return prisma.dailyEdition.findFirst({
      where: {
        status: EditionStatus.PUBLISHED,
      },
      orderBy: { editionDate: 'desc' },
      include: {
        articles: {
          orderBy: { displayOrder: 'asc' },
          include: { article: true },
        },
      },
    });
  },

  async listPublished(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.dailyEdition.findMany({
        where: { status: EditionStatus.PUBLISHED },
        orderBy: { editionDate: 'desc' },
        skip,
        take: limit,
        include: {
          articles: {
            orderBy: { displayOrder: 'asc' },
            include: {
              article: {
                select: {
                  id: true,
                  slug: true,
                  title: true,
                  category: true,
                  summary: true,
                  difficulty: true,
                  estimatedReadingMinutes: true,
                  tags: true,
                },
              },
            },
          },
        },
      }),
      prisma.dailyEdition.count({
        where: { status: EditionStatus.PUBLISHED },
      }),
    ]);

    return { items, total };
  },
};
