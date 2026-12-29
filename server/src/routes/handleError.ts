import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../errors';
import { StageRuleError } from '../rules/stages';

function describeZodError(error: ZodError): string {
  return error.issues
    .map((issue) => (issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
    .join('; ');
}

function toApiError(error: unknown): ApiError | null {
  if (error instanceof ApiError) return error;
  if (error instanceof ZodError) return new ApiError(400, 'INVALID_REQUEST', describeZodError(error));
  if (error instanceof StageRuleError) return new ApiError(422, 'RULE_BROKEN', error.message);

  // Express itself rejects broken JSON, bodies that are too large and badly encoded addresses.
  const status = error instanceof Error && 'status' in error ? Number(error.status) : 500;
  if (status >= 400 && status < 500) {
    return new ApiError(status, 'INVALID_REQUEST', 'The request could not be read.');
  }
  return null;
}

/** Turns every error into the same JSON shape. Unexpected errors are logged, never shown. */
// Express only treats this as an error handler if it has four arguments.
export const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  const known = toApiError(error);
  if (!known) console.error(error);

  const { status, code, message } = known ?? new ApiError(500, 'INTERNAL', 'Something went wrong.');
  res.status(status).json({ error: { code, message } });
};
