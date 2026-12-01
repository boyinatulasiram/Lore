import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { sendError } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ err, path: req.path, method: req.method }, err.message);
    }
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Invalid request data.', err.flatten().fieldErrors);
    return;
  }

  // Handle Prisma known errors without leaking database internals
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code: unknown }).code === 'string'
  ) {
    const prismaCode = (err as { code: string }).code;
    if (prismaCode === 'P2002') {
      sendError(res, 409, 'CONFLICT', 'A record with this identifier already exists.');
      return;
    }
    if (prismaCode === 'P2025') {
      sendError(res, 404, 'RESOURCE_NOT_FOUND', 'The requested record was not found.');
      return;
    }
    if (prismaCode === 'P1001' || prismaCode === 'P1002') {
      logger.error({ err, path: req.path }, 'Database connection error');
      sendError(res, 503, 'DATABASE_UNAVAILABLE', 'The database is temporarily unavailable.');
      return;
    }
  }

  logger.error({ err, path: req.path, method: req.method }, 'Unhandled server error');
  sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
}
