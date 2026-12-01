import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  let dbHealthy = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch {
    dbHealthy = false;
  }

  const aiConfigured =
    (env.AI_PROVIDER === 'gemini' && Boolean(env.GEMINI_API_KEY)) ||
    (env.AI_PROVIDER === 'groq' && Boolean(env.GROQ_API_KEY));

  const payload = {
    status: dbHealthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    components: {
      application: { status: 'up' },
      database: { status: dbHealthy ? 'up' : 'down' },
      aiProvider: {
        activeProvider: env.AI_PROVIDER,
        configured: aiConfigured,
        status: aiConfigured ? 'ready' : 'unconfigured',
      },
      worker: {
        schedulerEnabled: env.ENABLE_SCHEDULER,
        cron: env.GENERATION_CRON,
        timezone: env.GENERATION_TIMEZONE,
      },
    },
  };

  // Public site remains operational as long as DB is up, even if AI is unconfigured
  const statusCode = dbHealthy ? 200 : 503;
  return sendSuccess(res, payload, {}, statusCode);
});
