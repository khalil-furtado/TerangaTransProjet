import type { Request, Response, NextFunction } from 'express';
import { verifyToken, type JwtPayload } from '../auth.js';

export type AuthedRequest = Request & { user?: JwtPayload };

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentification requise' });
    return;
  }
  try {
    req.user = verifyToken(h.slice(7));
    next();
  } catch {
    res.status(401).json({ message: 'Token invalide ou expiré' });
  }
}
