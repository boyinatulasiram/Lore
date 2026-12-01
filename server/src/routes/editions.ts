import { Router } from 'express';
import { z } from 'zod';
import { editionService } from '../services/editionService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const editionsRouter = Router();

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

editionsRouter.get('/today', async (_req, res, next) => {
  try {
    const result = await editionService.getTodaysEdition();
    res.set('Cache-Control', 'public, max-age=60');
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

editionsRouter.get('/', async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query);
    const result = await editionService.listEditions(page, limit);
    res.set('Cache-Control', 'public, max-age=60');
    sendSuccess(res, result.editions, result.meta);
  } catch (err) {
    next(err);
  }
});

editionsRouter.get('/:date', async (req, res, next) => {
  try {
    const edition = await editionService.getEditionByDate(req.params.date);
    res.set('Cache-Control', 'public, max-age=3600');
    sendSuccess(res, edition);
  } catch (err) {
    next(err);
  }
});
