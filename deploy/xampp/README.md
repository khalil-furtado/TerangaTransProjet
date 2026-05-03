# Déployer TerangaTrans avec XAMPP (Apache)

Ce guide permet de servir le **frontend Angular** via **Apache (XAMPP)** et de faire un **reverse-proxy** de `/api` vers le backend Node.

## Résultat attendu

- Application: `http://localhost/`
- API: `http://localhost/api/...` (Apache → `http://127.0.0.1:3000/api/...`)

## 1) Construire le frontend Angular

Dans un terminal :

```bash
cd frontend
npm install
npm run build
```

Le build se trouve typiquement dans :

- `frontend/dist/frontend/browser`

Copie ce dossier **(son contenu)** vers :

- `C:\xampp\htdocs\terangatrans`

Tu dois avoir un `index.html` à :

- `C:\xampp\htdocs\terangatrans\index.html`

## 2) Démarrer l’API (backend Node)

Dans un autre terminal :

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

L’API doit afficher quelque chose comme :

- `API TerangaTrans sur http://localhost:3000`

## 3) Activer les modules Apache nécessaires (XAMPP)

Édite `C:\xampp\apache\conf\httpd.conf` et vérifie que ces lignes sont **décommentées** :

- `LoadModule proxy_module modules/mod_proxy.so`
- `LoadModule proxy_http_module modules/mod_proxy_http.so`
- `LoadModule rewrite_module modules/mod_rewrite.so`
- `LoadModule headers_module modules/mod_headers.so`

## 4) Ajouter la config Apache TerangaTrans

1. Copie `deploy/xampp/httpd-terangatrans.conf` vers :

- `C:\xampp\apache\conf\extra\httpd-terangatrans.conf`

2. Dans `C:\xampp\apache\conf\httpd.conf`, ajoute (ou vérifie) :

```
Include conf/extra/httpd-terangatrans.conf
```

3. Redémarre **Apache** depuis le panneau de contrôle XAMPP.

## 5) Tester

- Ouvre `http://localhost/`
- Vérifie l’API via `http://localhost/api/health` (doit renvoyer `{ ok: true }`)

## Dépannage rapide

- **`Cannot GET /api/...`**: le backend Node n’est pas démarré sur `:3000` ou le proxy Apache n’est pas chargé.
- **Port 80 occupé**: change le port du `<VirtualHost *:80>` et de `Listen 80` (ex: 8080), puis ouvre `http://localhost:8080/`.
- **Erreur SQLite / better-sqlite3**: c’est côté backend Node. Dans ce mode “XAMPP”, Apache ne remplace pas Node, il le **proxy**. Si tu veux supprimer totalement SQLite/Node, il faut une migration backend (PHP+MySQL/MariaDB).

