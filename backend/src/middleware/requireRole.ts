import type { Response, NextFunction } from 'express';
import type { AuthedRequest } from './requireAuth.js';

export function requireRole(...roles: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const r = req.user?.role;
    if (!r || !roles.includes(r)) {
      res.status(403).json({ message: 'Accès refusé pour ce rôle' });
      return;
    }
    next();
  };
}
