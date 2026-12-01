import { ArticleCategory } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { articleService } from '../services/articleService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const articlesRouter = Router();

const listQuerySchema = z.object({
  category: z.nativeEnum(ArticleCategory).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

articlesRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const result = await articleService.listArticles(query);
    res.set('Cache-Control', 'public, max-age=120');
    sendSuccess(res, result.articles, result.meta);
  } catch (err) {
    next(err);
  }
});

articlesRouter.get('/:slug', async (req, res, next) => {
  try {
    const article = await articleService.getArticleBySlug(req.params.slug);
    res.set('Cache-Control', 'public, max-age=3600');
    sendSuccess(res, article);
  } catch (err) {
    next(err);
  }
});
