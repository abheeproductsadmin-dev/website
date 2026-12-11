import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { DbNotConfiguredError, userFacingDbMessage } from './db';

/** Express 4 does not catch rejected promises: route them to the error handler. */
export const ah =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra?: Record<string, unknown>) {
    super(message);
  }
}

export function parseBody<T>(schema: ZodType<T>, body: unknown, message = 'Please check the highlighted fields.'): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.');
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    throw new HttpError(400, message, { fieldErrors });
  }
  return parsed.data;
}

const buckets = new Map<string, { count: number; resetAt: number }>();
/** Simple per-instance IP rate limiter for public write endpoints. */
export function rateLimit(name: string, max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (buckets.size > 5000) for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k);
    const key = `${name}:${req.ip}`;
    const b = buckets.get(key);
    if (!b || now > b.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (b.count >= max) {
      res.setHeader('Retry-After', String(Math.ceil((b.resetAt - now) / 1000)));
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    b.count += 1;
    next();
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (res.headersSent) return;
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, ...(err.extra ?? {}) });
    return;
  }
  if (err instanceof DbNotConfiguredError) {
    res.status(503).json({ error: err.message });
    return;
  }
  const dbMsg = userFacingDbMessage(err);
  if (dbMsg) {
    const code = (err as { code?: string }).code;
    res.status(code === 'P0002' ? 404 : 409).json({ error: dbMsg });
    return;
  }
  const pgCode = (err as { code?: string })?.code;
  if (pgCode === '23505') {
    const detail = String((err as { detail?: string }).detail ?? '');
    const field = /\((\w+)\)/.exec(detail)?.[1];
    res.status(409).json({ error: field ? `That ${field.replace('_', ' ')} is already used. Choose another.` : 'That value is already used.' });
    return;
  }
  if (pgCode === '22P02') {
    res.status(404).json({ error: 'Not found.' });
    return;
  }
  const status = typeof (err as { status?: number })?.status === 'number' ? (err as { status: number }).status : 500;
  if (status >= 500) console.error('Unhandled API error:', err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side. Please try again.' : 'Invalid request.' });
}
