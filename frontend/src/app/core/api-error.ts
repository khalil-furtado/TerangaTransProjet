import { HttpErrorResponse } from '@angular/common/http';

/** Extrait le message d’erreur renvoyé par l’API, avec libellés clairs pour les cas réseau. */
export function readApiError(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error;
    if (body && typeof body === 'object' && 'message' in body) {
      const m = (body as { message: unknown }).message;
      if (typeof m === 'string' && m.trim().length > 0) {
        return m;
      }
    }
    if (err.status === 0) {
      return 'Connexion impossible au serveur. Vérifiez que l’API est démarrée (ex. `npm run dev` dans le dossier backend) et que l’URL dans `environment.ts` est correcte.';
    }
    if (err.status === 401) {
      return typeof body === 'object' && body && 'message' in body
        ? String((body as { message: string }).message)
        : 'Identifiants incorrects ou session expirée. Reconnectez-vous.';
    }
    if (err.status === 403) {
      return typeof body === 'object' && body && 'message' in body
        ? String((body as { message: string }).message)
        : 'Vous n’avez pas les droits pour cette action.';
    }
    if (err.status === 404) {
      if (typeof body === 'object' && body && 'message' in body) {
        return String((body as { message: string }).message);
      }
      if (typeof body === 'string' && /Cannot\s+(GET|POST|PUT|PATCH|DELETE)\s+\//i.test(body)) {
        return 'L’API ne connaît pas cette route (serveur trop ancien ou mauvais service sur le port). Arrêtez le processus Node sur le port de l’API, puis dans le dossier « backend » exécutez : npm run build puis npm start (ou npm run dev). Vérifiez aussi l’URL dans environment.ts (ex. http://localhost:3000/api).';
      }
      return 'Ressource introuvable.';
    }
    if (err.status === 400 && typeof body === 'string' && body.includes('<!DOCTYPE')) {
      return 'Réponse inattendue du serveur (souvent une erreur côté API). Vérifiez que le backend TerangaTrans est bien démarré et à jour.';
    }
    if (err.status === 409) {
      return typeof body === 'object' && body && 'message' in body
        ? String((body as { message: string }).message)
        : 'Conflit : cette ressource existe déjà ou est déjà utilisée.';
    }
    if (err.status >= 500) {
      return 'Le serveur a rencontré une erreur. Réessayez dans un instant.';
    }
  }
  return fallback;
}
