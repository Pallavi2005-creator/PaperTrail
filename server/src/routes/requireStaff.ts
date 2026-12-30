import type { Request, RequestHandler, Response } from 'express';
import { findSession, type StaffMember } from '../auth/sessions';
import { ApiError } from '../errors';

export const SESSION_COOKIE = 'papertrail_session';

export function getSessionToken(req: Request): string | null {
  const token: unknown = req.cookies[SESSION_COOKIE];
  return typeof token === 'string' ? token : null;
}

/** Lets only signed-in staff through, and remembers who it is for the route. */
export const requireStaff: RequestHandler = async (req, res, next) => {
  const token = getSessionToken(req);
  const staff = token && (await findSession(token));
  if (!staff) throw new ApiError(401, 'NOT_SIGNED_IN', 'Please sign in.');
  res.locals.staff = staff;
  next();
};

/** The signed-in person. Only for routes behind `requireStaff`. */
export function getStaff(res: Response): StaffMember {
  return res.locals.staff;
}
