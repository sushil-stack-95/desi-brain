# Server Deployment Guide (`desi-brain`)

## 1. Environment Variables
- Copy `apps/api/.env.example` -> `apps/api/.env` (set `AUTH_SECRET`, MySQL, Redis).
- Copy `apps/web/.env.example` -> `apps/web/.env.production` (set `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` and `NEXT_PUBLIC_API_URL=https://yourdomain.com`).

## 2. Build Static Web + API
```bash
npm ci
npm run build
```
- Static website output: `apps/web/out/` (0 MB extra Node RAM on Nginx).
- API server entrypoint: `apps/api/dist/main.js` (port `4000`).

## 3. Start Databases & API
```bash
docker compose up -d
pm2 start deploy/ecosystem.config.cjs
pm2 save
```

## 4. Configure Nginx + HTTPS
1. Copy `deploy/nginx-desi-brain.conf` to `/etc/nginx/sites-available/desi-brain.conf`, update `server_name` and `root`.
2. Symlink to `/etc/nginx/sites-enabled/`, test `sudo nginx -t`, and reload `sudo systemctl reload nginx`.
3. Enable free SSL via Certbot: `sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com`.
