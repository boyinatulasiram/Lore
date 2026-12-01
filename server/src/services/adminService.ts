import { ArticleStatus, EditionStatus } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors.js';

export const adminService = {
  async login(username: string, password: string) {
    let admin = await prisma.adminUser.findUnique({ where: { username } });

    if (!admin) {
      // Bootstrap initial admin from environment if no admin users exist yet
      const totalAdmins = await prisma.adminUser.count();
      if (totalAdmins === 0 && username === env.ADMIN_USERNAME) {
        admin = await prisma.adminUser.create({
          data: {
            username: env.ADMIN_USERNAME,
            passwordHash: hashPassword(env.ADMIN_PASSWORD),
          },
        });
      }
    }

    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      throw new UnauthorizedError('Invalid username or password.');
    }

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    return { id: admin.id, username: admin.username };
  },

  async listEditions(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.dailyEdition.findMany({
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
                  status: true,
                  estimatedReadingMinutes: true,
                },
              },
            },
          },
        },
      }),
      prisma.dailyEdition.count(),
    ]);

    return {
      editions: items.map((ed) => ({
        ...ed,
        editionDate: ed.editionDate.toISOString().slice(0, 10),
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async getEditionById(id: string) {
    const edition = await prisma.dailyEdition.findUnique({
      where: { id },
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

    return {
      ...edition,
      editionDate: edition.editionDate.toISOString().slice(0, 10),
    };
  },

  async updateArticle(
    id: string,
    data: {
      title?: string;
      summary?: string;
      content?: object;
      difficulty?: string;
      estimatedReadingMinutes?: number;
      tags?: string[];
      sources?: object[];
    }
  ) {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Article not found.');
    }

    const nextStatus =
      existing.status === ArticleStatus.REJECTED ? ArticleStatus.IN_REVIEW : existing.status;

    return prisma.article.update({
      where: { id },
      data: {
        ...data,
        status: nextStatus,
      },
    });
  },

  async approveArticle(id: string) {
    const article = await prisma.article.findUnique({
      where: { id },
      include: { editionLinks: true },
    });

    if (!article) {
      throw new NotFoundError('Article not found.');
    }
    if (article.status === ArticleStatus.PUBLISHED) {
      throw new ConflictError('Article is already published.');
    }

    const updated = await prisma.article.update({
      where: { id },
      data: {
        status: ArticleStatus.APPROVED,
        rejectionReason: null,
      },
    });

    // Check if parent edition now has all 6 articles approved -> mark READY
    for (const link of article.editionLinks) {
      const edition = await prisma.dailyEdition.findUnique({
        where: { id: link.editionId },
        include: {
          articles: { include: { article: { select: { status: true } } } },
        },
      });
      if (
        edition &&
        edition.status !== EditionStatus.PUBLISHED &&
        edition.articles.length === 6 &&
        edition.articles.every((ea) => ea.article.status === ArticleStatus.APPROVED)
      ) {
        await prisma.dailyEdition.update({
          where: { id: edition.id },
          data: { status: EditionStatus.READY },
        });
      }
    }

    return updated;
  },

  async rejectArticle(id: string, reason: string) {
    const article = await prisma.article.findUnique({
      where: { id },
      include: { editionLinks: true },
    });

    if (!article) {
      throw new NotFoundError('Article not found.');
    }
    if (article.status === ArticleStatus.PUBLISHED) {
      throw new ConflictError('Cannot reject an already published article.');
    }

    const updated = await prisma.article.update({
      where: { id },
      data: {
        status: ArticleStatus.REJECTED,
        rejectionReason: reason,
      },
    });

    for (const link of article.editionLinks) {
      await prisma.dailyEdition.updateMany({
        where: {
          id: link.editionId,
          status: EditionStatus.READY,
        },
        data: { status: EditionStatus.IN_REVIEW },
      });
    }

    return updated;
  },
};
