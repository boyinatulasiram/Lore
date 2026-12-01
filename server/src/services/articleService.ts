import { ArticleCategory } from '@prisma/client';
import { articleRepository } from '../repositories/articleRepository.js';
import { NotFoundError } from '../utils/errors.js';

export const articleService = {
  async getArticleBySlug(slug: string) {
    const article = await articleRepository.findPublishedBySlug(slug);
    if (!article) {
      throw new NotFoundError(`Article "${slug}" was not found.`);
    }

    let editionContext: {
      editionNumber: number;
      editionDate: string;
      previousArticle: { slug: string; title: string; category: ArticleCategory } | null;
      nextArticle: { slug: string; title: string; category: ArticleCategory } | null;
    } | null = null;

    const link = article.editionLinks[0];
    if (link?.edition) {
      const siblings = link.edition.articles
        .map((ea) => ea.article)
        .filter((a) => a.status === 'PUBLISHED');
      const idx = siblings.findIndex((a) => a.slug === article.slug);

      editionContext = {
        editionNumber: link.edition.editionNumber,
        editionDate: link.edition.editionDate.toISOString().slice(0, 10),
        previousArticle:
          idx > 0
            ? {
                slug: siblings[idx - 1].slug,
                title: siblings[idx - 1].title,
                category: siblings[idx - 1].category,
              }
            : null,
        nextArticle:
          idx >= 0 && idx < siblings.length - 1
            ? {
                slug: siblings[idx + 1].slug,
                title: siblings[idx + 1].title,
                category: siblings[idx + 1].category,
              }
            : null,
      };
    }

    return {
      id: article.id,
      slug: article.slug,
      title: article.title,
      category: article.category,
      summary: article.summary,
      content: article.content,
      difficulty: article.difficulty,
      estimatedReadingMinutes: article.estimatedReadingMinutes,
      tags: article.tags,
      sources: article.sources,
      publishedAt: article.publishedAt?.toISOString() ?? null,
      editionContext,
    };
  },

  async listArticles(params: { category?: ArticleCategory; page: number; limit: number }) {
    const { items, total } = await articleRepository.listPublished(params);
    return {
      articles: items,
      meta: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    };
  },

  async searchArticles(params: {
    q: string;
    category?: ArticleCategory;
    page: number;
    limit: number;
  }) {
    const { items, total } = await articleRepository.searchPublished(
      params.q,
      params.category,
      params.page,
      params.limit
    );
    return {
      articles: items,
      meta: {
        query: params.q,
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
      },
    };
  },
};
