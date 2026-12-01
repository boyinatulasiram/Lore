import { ArticleCategory } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { articleService } from '../services/articleService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const searchRouter = Router();

const searchQuerySchema = z.object({
  q: z.string().trim().min(1, 'Search query "q" is required.').max(100),
  category: z.nativeEnum(ArticleCategory).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

searchRouter.get('/', async (req, res, next) => {
  try {
    const params = searchQuerySchema.parse(req.query);
    const result = await articleService.searchArticles(params);
    sendSuccess(res, result.articles, result.meta);
  } catch (err) {
    next(err);
  }
});
