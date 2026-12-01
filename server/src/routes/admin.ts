import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  ADMIN_COOKIE_NAME,
  AuthenticatedRequest,
  createAdminSessionToken,
  requireAdminAuth,
  verifyAdminOrigin,
} from '../middleware/adminAuth.js';
import { adminService } from '../services/adminService.js';
import { publishingService } from '../services/publishingService.js';
import { generationService } from '../services/generationService.js';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const adminRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Please try again later.',
    },
  },
});

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const updateArticleSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  summary: z.string().min(10).max(500).optional(),
  content: z.record(z.unknown()).optional(),
  difficulty: z.string().min(1).max(40).optional(),
  estimatedReadingMinutes: z.number().int().min(1).max(60).optional(),
  tags: z.array(z.string().min(1).max(40)).max(10).optional(),
  sources: z
    .array(
      z.object({
        title: z.string().min(1),
        url: z.string().url(),
        publisher: z.string().optional(),
        publishedDate: z.string().optional(),
      })
    )
    .optional(),
});

const rejectSchema = z.object({
  reason: z.string().trim().min(3, 'A rejection reason is required.').max(500),
});

adminRouter.use(verifyAdminOrigin);

adminRouter.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { username, password } = loginSchema.parse(req.body);
    const admin = await adminService.login(username, password);
    const token = createAdminSessionToken(admin.id, admin.username);

    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: 12 * 60 * 60 * 1000,
      path: '/',
    });

    sendSuccess(res, { admin });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/logout', (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  sendSuccess(res, { loggedOut: true });
});

adminRouter.use(requireAdminAuth);

adminRouter.get('/me', (req: AuthenticatedRequest, res) => {
  sendSuccess(res, { admin: req.admin });
});

adminRouter.get('/editions', async (req, res, next) => {
  try {
    const page = z.coerce.number().int().min(1).default(1).parse(req.query.page);
    const limit = z.coerce.number().int().min(1).max(50).default(20).parse(req.query.limit);
    const result = await adminService.listEditions(page, limit);
    sendSuccess(res, result.editions, result.meta);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/editions/:id', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const edition = await adminService.getEditionById(id);
    sendSuccess(res, edition);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/articles/:id', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const data = updateArticleSchema.parse(req.body);
    const updated = await adminService.updateArticle(id, data);
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/articles/:id/approve', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const updated = await adminService.approveArticle(id);
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/articles/:id/reject', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const { reason } = rejectSchema.parse(req.body);
    const updated = await adminService.rejectArticle(id, reason);
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/editions/:id/publish', async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const published = await publishingService.publishEdition(
      id,
      req.admin?.username ?? 'admin'
    );
    sendSuccess(res, published);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/generation-jobs', async (_req, res, next) => {
  try {
    const jobs = await generationService.listJobs();
    sendSuccess(res, jobs);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/generation-jobs', async (req, res, next) => {
  try {
    const { editionDate } = z
      .object({ editionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })
      .parse(req.body);
    const job = await generationService.enqueueGenerationJob(editionDate);
    sendSuccess(res, job, {}, 202);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/generation-jobs/:id/retry', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const job = await generationService.retryGenerationJob(id);
    sendSuccess(res, job, {}, 202);
  } catch (err) {
    next(err);
  }
});
