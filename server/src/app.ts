import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { editionsRouter } from './routes/editions.js';
import { articlesRouter } from './routes/articles.js';
import { searchRouter } from './routes/search.js';
import { adminRouter } from './routes/admin.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sendError } from './utils/apiResponse.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false, // Frontend manages its own CSP / Mermaid inline SVGs
    })
  );

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const publicLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again shortly.',
      },
    },
  });

  app.use('/api/v1', publicLimiter);
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/editions', editionsRouter);
  app.use('/api/v1/articles', articlesRouter);
  app.use('/api/v1/search', searchRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use('/api', (_req, res) => {
    sendError(res, 404, 'RESOURCE_NOT_FOUND', 'API endpoint not found.');
  });

  app.use(errorHandler);

  return app;
}
