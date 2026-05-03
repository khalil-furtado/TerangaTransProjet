import type { ZodError, ZodIssue } from 'zod';

const labels: Record<string, string> = {
  email: 'L’email',
  password: 'Le mot de passe',
  name: 'Le nom',
  role: 'Le rôle',
  carrierId: 'L’identifiant du transporteur',
  originCity: 'La ville d’enlèvement',
  destinationCity: 'La ville de livraison',
  weightKg: 'Le poids',
  packageType: 'Le type de colis',
  description: 'La description',
  recipientName: 'Le nom du destinataire',
  recipientPhone: 'Le téléphone du destinataire',
  recipientAddress: 'L’adresse de livraison',
  atIso: 'La date et l’heure',
  slotTime: 'Le créneau horaire',
  type: 'Le type de rendez-vous',
  status: 'Le statut de la commande',
  active: 'Le statut actif / inactif',
  ownerUserId: 'Le compte propriétaire',
  pricePerKg: 'Le prix au kilo',
  origin: 'L’origine',
  destination: 'La destination',
  daysDeparture: 'Les jours de départ',
  tags: 'Les mots-clés (tags)',
};

function labelForPath(path: (string | number)[]): string {
  const key = path[path.length - 1];
  if (key === undefined) return 'Un champ';
  const k = String(key);
  return labels[k] ?? `Le champ « ${k} »`;
}

function issueToMessage(issue: ZodIssue): string {
  const label = labelForPath(issue.path);
  const key = issue.path[issue.path.length - 1];
  const k = key !== undefined ? String(key) : '';

  switch (issue.code) {
    case 'invalid_type': {
      const rec = (issue as { received?: string }).received;
      if (rec === 'undefined' || rec === 'NaN') {
        return `${label} est requis.`;
      }
      return `${label} a un format incorrect (reçu : ${String(rec)}).`;
    }
    case 'too_small': {
      const t = (issue as { type?: string; minimum?: number }).type;
      const min = (issue as { minimum?: number }).minimum;
      if (t === 'string') {
        return `${label} est trop court (minimum ${min} caractère(s)).`;
      }
      if (t === 'number') {
        return `${label} doit être strictement supérieur à ${min !== undefined ? min : 0}.`;
      }
      if (t === 'array') {
        return `${label} : au moins ${min} élément(s) requis.`;
      }
      return `${label} est trop petit.`;
    }
    case 'too_big': {
      const t = (issue as { type?: string; maximum?: number }).type;
      const max = (issue as { maximum?: number }).maximum;
      if (t === 'string') {
        return `${label} est trop long (maximum ${max} caractères).`;
      }
      if (t === 'number') {
        return `${label} dépasse la valeur maximale autorisée.`;
      }
      return `${label} est trop grand.`;
    }
    case 'invalid_string': {
      const val = (issue as { validation?: string }).validation;
      if (val === 'email') {
        return `${label} n’est pas une adresse email valide (ex. nom@domaine.sn).`;
      }
      if (val === 'uuid') {
        if (k === 'carrierId') {
          return 'L’identifiant du transporteur n’est pas valide. Sélectionnez de nouveau le transporteur dans la liste.';
        }
        return `${label} n’est pas un identifiant valide (format attendu : UUID).`;
      }
      return issue.message && issue.message !== 'Invalid' ? `${label} : ${issue.message}` : `${label} a un format incorrect.`;
    }
    case 'invalid_enum_value': {
      const rec = (issue as { received?: string }).received;
      if (k === 'status') {
        return 'Le statut de commande n’est pas reconnu. Choisissez une valeur dans la liste (ex. en attente, confirmé, en transit, livré, annulé / codes : pending, confirmed, in_transit, delivered, cancelled).';
      }
      if (k === 'type') {
        return 'Le type de rendez-vous doit être « enlèvement » (pickup) ou « livraison » (delivery).';
      }
      if (k === 'role') {
        return 'Le rôle doit être « client » ou « transporteur » (codes : client, carrier).';
      }
      return `La valeur « ${String(rec)} » n’est pas autorisée pour ${label.toLowerCase()}.`;
    }
    case 'invalid_union':
      return 'Les données envoyées ne correspondent à aucun format attendu. Vérifiez chaque champ.';
    case 'custom': {
      if (issue.message === 'Date invalide' || (k === 'atIso' && issue.message?.toLowerCase().includes('date'))) {
        return 'La date du rendez-vous n’est pas valide. Choisissez une date réelle sur le calendrier.';
      }
      return issue.message || `${label} n’est pas valide.`;
    }
    case 'unrecognized_keys':
      return 'Des champs non autorisés ont été envoyés. Vérifiez le formulaire.';
    default:
      return issue.message ? `${label} : ${issue.message}` : `${label} est invalide.`;
  }
}

/**
 * Récupère un message lisible pour l’utilisateur (une ou plusieurs phrases en français).
 */
export function zodErrorMessage(err: ZodError): string {
  const parts = err.issues.map(issueToMessage);
  return [...new Set(parts)].join(' · ');
}
