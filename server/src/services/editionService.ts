import { editionRepository } from '../repositories/editionRepository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

export function parseUtcDateString(dateStr: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new ValidationError('Date must be in YYYY-MM-DD format.');
  }
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateStr) {
    throw new ValidationError('Invalid calendar date.');
  }
  return date;
}

export function formatEditionDto(
  edition: NonNullable<Awaited<ReturnType<typeof editionRepository.findLatestPublished>>>
) {
  const totalReadingMinutes = edition.articles.reduce(
    (sum, item) => sum + item.article.estimatedReadingMinutes,
    0
  );

  return {
    id: edition.id,
    editionDate: edition.editionDate.toISOString().slice(0, 10),
    editionNumber: edition.editionNumber,
    status: edition.status,
    publishedAt: edition.publishedAt?.toISOString() ?? null,
    totalReadingMinutes,
    articles: edition.articles.map((ea) => ({
      id: ea.article.id,
      slug: ea.article.slug,
      title: ea.article.title,
      category: ea.category,
      displayOrder: ea.displayOrder,
      summary: ea.article.summary,
      difficulty: ea.article.difficulty,
      estimatedReadingMinutes: ea.article.estimatedReadingMinutes,
      tags: ea.article.tags,
      publishedAt: ea.article.publishedAt?.toISOString() ?? null,
    })),
  };
}

export const editionService = {
  async getTodaysEdition() {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayDate = parseUtcDateString(todayStr);

    const exact = await editionRepository.findPublishedByDate(todayDate);
    if (exact) {
      return {
        edition: formatEditionDto(exact),
        isFallback: false,
        requestedDate: todayStr,
      };
    }

    const latest = await editionRepository.findLatestPublished();
    if (!latest) {
      return {
        edition: null,
        isFallback: false,
        requestedDate: todayStr,
      };
    }

    return {
      edition: formatEditionDto(latest),
      isFallback: true,
      requestedDate: todayStr,
    };
  },

  async getEditionByDate(dateStr: string) {
    const date = parseUtcDateString(dateStr);
    const edition = await editionRepository.findPublishedByDate(date);
    if (!edition) {
      throw new NotFoundError(`No published edition found for ${dateStr}.`);
    }
    return formatEditionDto(edition);
  },

  async listEditions(page: number, limit: number) {
    const { items, total } = await editionRepository.listPublished(page, limit);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      editions: items.map((ed) => ({
        id: ed.id,
        editionDate: ed.editionDate.toISOString().slice(0, 10),
        editionNumber: ed.editionNumber,
        publishedAt: ed.publishedAt?.toISOString() ?? null,
        totalReadingMinutes: ed.articles.reduce(
          (sum, item) => sum + item.article.estimatedReadingMinutes,
          0
        ),
        articles: ed.articles.map((ea) => ({
          id: ea.article.id,
          slug: ea.article.slug,
          title: ea.article.title,
          category: ea.category,
          summary: ea.article.summary,
          difficulty: ea.article.difficulty,
          estimatedReadingMinutes: ea.article.estimatedReadingMinutes,
          tags: ea.article.tags,
        })),
      })),
      meta: { page, limit, total, totalPages },
    };
  },
};
