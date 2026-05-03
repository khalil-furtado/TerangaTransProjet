# TerangaTrans — Agrégateur de transporteurs (GP)

Plateforme de mise en relation **clients / transporteurs** avec les fonctionnalités demandées pour le **Projet 3** :

| Fonctionnalité        | Implémentation |
| --------------------- | -------------- |
| Recherche par destination | API `GET /api/carriers?destination=` + page **Transporteurs** (Angular) |
| Affichage des prix    | Prix au kg (FCFA) et total commande (transport + 5 % frais) |
| Création de commandes | API `POST /api/orders` + page **Commande** |
| Prise de rendez-vous  | API `POST /api/appointments` + page **Rendez-vous** |
| Suivi des livraisons  | API `GET /api/tracking/:numero` + événements en base + page **Suivi** |

## Stack technique

- **Frontend** : Angular 19 (standalone, lazy routes, `HttpClient`, intercepteur JWT).
- **Backend** : Node.js + **Express** + TypeScript (alternative légère à Nest si l’outil CLI pose problème).
- **Base de données** : **SQLite** (SQL) via `better-sqlite3`, fichier `backend/data/terangatrans.db`.
- **Authentification** : inscription / connexion, **JWT** (Bearer), mots de passe hashés (**bcrypt**).

> En production : définir `JWT_SECRET` (long secret aléatoire), HTTPS, et éventuellement PostgreSQL à la place de SQLite.

## Démarrage

### 1. API

```bash
cd backend
npm install
npm run dev
```

L’API écoute sur **http://localhost:3000** (santé : `GET /api/health`). Les transporteurs fictifs sont insérés au premier démarrage si la table est vide.

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

Ouvrir **http://localhost:4200**. Créer un compte (**Inscription**), puis utiliser **Transporteurs**, **Commande**, **Rendez-vous**, **Suivi**.

### Compte administrateur (développement)

Si **aucun** utilisateur avec le rôle `admin` n’existe, l’API crée automatiquement (hors `NODE_ENV=production`) :

- **Email** : `admin@terangatrans.local` (surcharge possible avec `BOOTSTRAP_ADMIN_EMAIL`)
- **Mot de passe** : `AdminTeranga2026!` (surcharge avec `BOOTSTRAP_ADMIN_PASSWORD`)

En production, définir **`BOOTSTRAP_ADMIN_EMAIL`** et **`BOOTSTRAP_ADMIN_PASSWORD`** pour le premier admin, ou créer l’admin par script SQL.

### Rôles

| Rôle | Accès principal |
| ---- | ---------------- |
| **client** | Recherche, commande, RDV, suivi de ses colis |
| **carrier** | Profil GP lié au compte (créé à l’inscription), **Espace transporteur** : commandes où il est le transporteur, mise à jour du statut, suivi de ces envois |
| **admin** | **Administration** : statistiques, utilisateurs, transporteurs (actif / inactif), toutes les commandes + timeline |

L’URL de l’API est dans `frontend/src/environments/environment.ts` (`apiUrl`).

## Principaux endpoints (tous sous `/api`)

| Méthode | Chemin | Auth | Rôle |
| ------- | ------ | ---- | ---- |
| POST | `/auth/register` | Non | Création compte (`client` ou `carrier`) — un enregistrement **carriers** avec `owner_user_id` est créé pour les transporteurs |
| POST | `/auth/login` | Non | Obtention du JWT |
| GET | `/carriers` | Oui | Liste / filtre `destination`, `origin` |
| GET | `/carriers/:id` | Oui | Détail transporteur |
| POST | `/orders` | Oui | **client**, **admin** — création commande + suivi `TT-AAAA-NNN` |
| GET | `/orders/mine` | Oui | Mes commandes (client) |
| POST | `/appointments` | Oui | Création RDV |
| GET | `/appointments/mine` | Oui | Mes RDV |
| GET | `/tracking/:trackingNumber` | Oui | **client** : ses commandes · **carrier** : commandes sur son profil GP · **admin** : tout |
| GET/PATCH | `/carrier/me`, `/carrier/orders`, `/carrier/orders/:id/status` | Oui | **carrier** — profil, commandes, statut + synchro timeline |
| GET | `/admin/stats`, `/admin/users`, `/admin/carriers`, `/admin/orders` | Oui | **admin** |
| PATCH | `/admin/carriers/:id`, `/admin/orders/:id/status` | Oui | **admin** |
| GET | `/admin/orders/:id/tracking` | Oui | **admin** — timeline |

## Build production

```bash
cd backend && npm run build && npm start
cd frontend && npm run build
```

Servir le contenu de `frontend/dist/frontend/browser` derrière un reverse proxy qui route `/api` vers le backend.
