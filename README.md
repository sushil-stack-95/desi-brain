# Desi Brain & Strategy Hub (`Chaturanga & Chal` / `Desi Mind Arena`)

Zero-luck, pure strategy Indian board game collection built as a TypeScript monorepo.

## Workspaces
- `packages/game-engine`: Shared deterministic game rules, valid-move hints, Elo calculator, and Alpha-Beta/heuristic bots for:
  - **Kaooa** (Baaz vs Kawwe — 1 Vulture vs 7 Crows on 10-point star)
  - **Navakankari / Char-Bhar** (6 Men's, 9 Men's, 12 Men's with Diagonals + Flying Rule)
  - **Bagh-Bakri / Aadu Puli Attam** (Standard 3T/15G 23-node & Mini 2T/8G 13-node)
  - **Pallanguzhi / Alaguli Mane** (2×5 / 2×7 pits, 4/5/6 seeds, CW/CCW relay sowing)
  - **Classic Chess** (`chess.js` + Bullet/Blitz/Rapid clocks) & **4-Player Chaturanga** (4P FFA & 2v2 Allies)
- `apps/api`: NestJS + Socket.io real-time server (`/chess`, `/navakankari`, `/bagh-bakri`, `/pallanguzhi`, `/kaooa`) with private rooms and 7-second auto-bot fallback matchmaking.
- `apps/web`: Next.js App Router (static-export ready for Capacitor Android APK/AAB) featuring 5 Modern Heritage themes, English/Hinglish/Hindi toggle, Web Audio & Haptics manager, 30s visual rule cards, and interactive SVG boards.
- `infra/mysql/schema.sql` & `docker-compose.yml`: Shared MySQL 8.4 + Redis 7 schema (`users`, `user_game_stats`, `matches`, `user_inventory`).

## Commands
```bash
npm install
npm test
npm run typecheck
npm run build
npm run dev:api
npm run dev:web
npm run android:sync
npm run android:apk
```

## Android App (Capacitor)
- Native project lives in `apps/web/android` (`appId: in.desibrain.arena`, `Desi Brain Arena`).
- Includes `@capacitor/haptics`, `@capacitor/status-bar`, and `@capacitor/app` (hardware back button + theme-matched status bar + safe-area inset support).
- `npm run android:apk` builds the static Next.js export (`apps/web/out`), syncs assets/plugins to Capacitor, and compiles `apps/web/android/app/build/outputs/apk/debug/app-debug.apk`.
