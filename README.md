# Desi Race & Dice Hub (*Kaudi & Chaupar*)

A lightweight, offline-first + real-time multiplayer Indian race & dice games hub built with Next.js (Capacitor-ready static export), NestJS + Socket.io, Redis, and MySQL.

## Workspace Layout
- `packages/game-engine` — Shared deterministic rules, dice/Kaudi RNG, Bot AI (`easy`/`medium`/`hard`), and localization labels.
- `apps/api` — NestJS + Socket.io backend with namespaces (`/ludo`, `/ashta`, `/pachisi`, `/moksha`, `/vimaanam`), private rooms, and 7-second auto-bot fallback matchmaking.
- `apps/web` — Next.js App Router frontend with SVG game boards, 6 Modern Heritage themes, 4 token skins, and Web Audio API synthesized Desi ASMR SFX.
- `infra/mysql/init.sql` & `docker-compose.yml` — MySQL 8.4 + Redis 7 local infrastructure.

## Quick Start
```bash
pnpm install
pnpm test
pnpm build
```

Run the frontend and backend in separate terminals:
```bash
pnpm dev:api
pnpm dev:web
```
