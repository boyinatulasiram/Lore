import cron, { ScheduledTask } from 'node-cron';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';
import { generationService } from '../services/generationService.js';
import { logger } from '../utils/logger.js';

let scheduledTask: ScheduledTask | null = null;

async function triggerDailyIfNeeded() {
  const todayStr = new Date().toISOString().slice(0, 10);
  try {
    const todayDate = new Date(`${todayStr}T00:00:00.000Z`);
    const existing = await prisma.dailyEdition.findUnique({ where: { editionDate: todayDate } });
    if (existing) {
      return;
    }
    logger.info({ editionDate: todayStr }, 'Scheduler triggering daily edition generation');
    await generationService.enqueueGenerationJob(todayStr);
  } catch (err) {
    logger.warn({ editionDate: todayStr, err }, 'Scheduled generation skipped or failed');
  }
}

export function startScheduler() {
  if (!env.ENABLE_SCHEDULER) {
    logger.info('Background generation scheduler disabled (ENABLE_SCHEDULER=false)');
    return;
  }

  if (!cron.validate(env.GENERATION_CRON)) {
    logger.error({ cron: env.GENERATION_CRON }, 'Invalid GENERATION_CRON expression');
    return;
  }

  scheduledTask = cron.schedule(
    env.GENERATION_CRON,
    () => {
      void triggerDailyIfNeeded();
    },
    {
      timezone: env.GENERATION_TIMEZONE,
    }
  );

  logger.info(
    { cron: env.GENERATION_CRON, timezone: env.GENERATION_TIMEZONE },
    'Background generation scheduler started'
  );
}

export function stopScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    logger.info('Background generation scheduler stopped');
  }
}
