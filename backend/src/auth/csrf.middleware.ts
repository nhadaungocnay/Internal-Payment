import { NextFunction, Request, Response } from 'express';

/**
 * ttnb#479: double-submit CSRF check for cookie-authenticated browser
 * requests. Mutating requests carrying the access cookie (and no
 * Authorization header) must echo the csrf_token cookie in the
 * x-csrf-token header. Bearer clients and /auth/* credential
 * endpoints are exempt.
 */
export function csrfCookieMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  if (!mutating) return next();
  const path = req.path || '';
  if (path.startsWith('/auth/') || path.startsWith('/v1/auth/')) return next();
  if (req.headers.authorization) return next();
  const accessCookie = (req as any).cookies?.access_token;
  if (!accessCookie) return next();
  const headerToken = req.headers['x-csrf-token'];
  const cookieToken = (req as any).cookies?.csrf_token;
  if (!headerToken || !cookieToken || headerToken !== cookieToken) {
    res.status(403).json({
      success: false,
      message: 'CSRF token missing or invalid',
    });
    return;
  }
  next();
}
