import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export type AppRole = 'client' | 'carrier' | 'admin';

export function roleGuard(allowed: AppRole[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const r = auth.user()?.role;
    if (r && allowed.includes(r as AppRole)) return true;
    /** Réservé à certains rôles : redirection discrète → on signale via query (bannière app). */
    return router.createUrlTree(['/'], { queryParams: { acces: 'refuse' } });
  };
}
