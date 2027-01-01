import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type { GameKey as StrategyGameKey } from '@desi-brain/game-engine';
import type { GameKey as RaceGameKey } from '@desi-brain/race-engine';
import { Redis } from 'ioredis';
import mysql from 'mysql2/promise';

export type UnifiedGameKey = StrategyGameKey | RaceGameKey;

export interface UserRecord {
  id: string;
  username: string;
  avatarId: string;
  coins: number;
  preferredLang: 'en' | 'hinglish' | 'hi';
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  avatarId: string;
  eloRating: number;
  wins: number;
  losses: number;
  winStreak: number;
}

export interface InventoryItem {
  itemType: 'theme' | 'piece_pack' | 'title_badge' | 'ad_free_bundle';
  itemKey: string;
}

export interface EarlyAccessRecord {
  email: string;
  appSource: 'desi_race' | 'desi_brain' | 'both';
  createdAt: string;
}

export interface UserQueryRecord {
  id: string;
  name: string;
  email: string;
  category: 'bug' | 'feature' | 'feedback' | 'other';
  message: string;
  appSource: 'desi_race' | 'desi_brain';
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface RaceStoredStats {
  username: string;
  gameKey: 'ludo' | 'ashta' | 'moksha';
  elo: number;
  wins: number;
  winStreak: number;
}

const INITIAL_RACE_STATS: RaceStoredStats[] = [
  { username: 'ChauparUstad_99', gameKey: 'ludo', elo: 1640, wins: 84, winStreak: 7 },
  { username: 'GalliChampion', gameKey: 'ludo', elo: 1585, wins: 71, winStreak: 5 },
  { username: 'KaudiKing_IN', gameKey: 'ashta', elo: 1610, wins: 63, winStreak: 6 },
  { username: 'ChowkaRani', gameKey: 'ashta', elo: 1525, wins: 52, winStreak: 4 },
  { username: 'MeeraDice', gameKey: 'moksha', elo: 1540, wins: 58, winStreak: 4 },
  { username: 'HostelLudoPro', gameKey: 'ludo', elo: 1410, wins: 42, winStreak: 2 },
  { username: 'SeedhiMaster', gameKey: 'moksha', elo: 1460, wins: 39, winStreak: 3 },
];

@Injectable()
export class PersistenceService implements OnModuleInit, OnModuleDestroy {
  private pool: mysql.Pool | null = null;
  private redis: Redis | null = null;
  private readonly memUsers = new Map<string, UserRecord>();
  private readonly memStats = new Map<string, Map<UnifiedGameKey, LeaderboardEntry>>();
  private readonly memInventory = new Map<string, InventoryItem[]>();
  private readonly memKv = new Map<string, string>();
  private readonly memEarlyAccess = new Map<string, EarlyAccessRecord>();
  private readonly memQueries: UserQueryRecord[] = [];
  private readonly memRaceStats: RaceStoredStats[] = [...INITIAL_RACE_STATS];
  private readonly authSecret = process.env.AUTH_SECRET ?? 'desi-brain-dev-secret-change-in-prod';

  async onModuleInit(): Promise<void> {
    if (process.env.MYSQL_HOST || process.env.DATABASE_URL) {
      try {
        this.pool = mysql.createPool(
          process.env.DATABASE_URL
            ? { uri: process.env.DATABASE_URL, waitForConnections: true, connectionLimit: 10 }
            : {
                host: process.env.MYSQL_HOST ?? '127.0.0.1',
                port: Number(process.env.MYSQL_PORT ?? 3306),
                user: process.env.MYSQL_USER ?? 'desi_app',
                password: process.env.MYSQL_PASSWORD ?? 'desi_app_dev',
                database: process.env.MYSQL_DATABASE ?? 'desi_arena',
                waitForConnections: true,
                connectionLimit: 10,
              },
        );
        await this.pool.query('SELECT 1');
      } catch {
        this.pool = null;
      }
    }

    if (process.env.REDIS_URL) {
      try {
        this.redis = new Redis(process.env.REDIS_URL, {
          lazyConnect: true,
          maxRetriesPerRequest: 1,
        });
        await this.redis.connect();
      } catch {
        this.redis = null;
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end().catch(() => {});
      this.pool = null;
    }
    if (this.redis) {
      this.redis.disconnect();
      this.redis = null;
    }
  }

  isDatabaseConnected(): boolean {
    return this.pool !== null;
  }

  isRedisConnected(): boolean {
    return this.redis !== null && this.redis.status === 'ready';
  }

  signToken(userId: string, username: string): string {
    const payload = Buffer.from(JSON.stringify({ sub: userId, u: username, iat: Date.now() })).toString('base64url');
    const sig = createHmac('sha256', this.authSecret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  verifyToken(token: unknown): { userId: string; username: string } | null {
    if (typeof token !== 'string' || !token.includes('.')) return null;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = createHmac('sha256', this.authSecret).update(payload).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        sub?: string;
        u?: string;
      };
      if (!parsed.sub || !parsed.u) return null;
      return { userId: String(parsed.sub), username: String(parsed.u) };
    } catch {
      return null;
    }
  }

  async createOrLoadGuest(
    username?: string,
    preferredLang: 'en' | 'hinglish' | 'hi' = 'en',
  ): Promise<{ user: UserRecord; token: string }> {
    const cleanName =
      (username?.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) ||
        `DesiPlayer_${Math.random().toString(36).slice(2, 7)}`).slice(0, 48);

    if (this.pool) {
      const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
        'SELECT id, username, avatar_id, coins, preferred_lang FROM users WHERE username = ? LIMIT 1',
        [cleanName],
      );
      if (rows.length > 0) {
        const r = rows[0];
        const user: UserRecord = {
          id: String(r.id),
          username: String(r.username),
          avatarId: String(r.avatar_id),
          coins: Number(r.coins),
          preferredLang: r.preferred_lang as UserRecord['preferredLang'],
        };
        return { user, token: this.signToken(user.id, user.username) };
      }

      const [res] = await this.pool.query<mysql.ResultSetHeader>(
        `INSERT INTO users (app_source, username, avatar_id, coins, preferred_lang, auth_provider)
         VALUES ('app2_brain', ?, 'lotus-gold', 100, ?, 'guest')`,
        [cleanName, preferredLang],
      );
      const user: UserRecord = {
        id: String(res.insertId),
        username: cleanName,
        avatarId: 'lotus-gold',
        coins: 100,
        preferredLang,
      };
      return { user, token: this.signToken(user.id, user.username) };
    }

    const existing = Array.from(this.memUsers.values()).find((u) => u.username === cleanName);
    if (existing) {
      return { user: existing, token: this.signToken(existing.id, existing.username) };
    }
    const id = String(this.memUsers.size + 1);
    const user: UserRecord = {
      id,
      username: cleanName,
      avatarId: 'lotus-gold',
      coins: 100,
      preferredLang,
    };
    this.memUsers.set(id, user);
    return { user, token: this.signToken(user.id, user.username) };
  }

  async getLeaderboard(gameKey: UnifiedGameKey, limit = 20): Promise<LeaderboardEntry[]> {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
    if (this.pool) {
      const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
        `SELECT s.user_id, u.username, u.avatar_id, s.elo_rating, s.wins, s.losses, s.win_streak
         FROM user_game_stats s
         JOIN users u ON u.id = s.user_id
         WHERE s.game_key = ?
         ORDER BY s.elo_rating DESC
         LIMIT ?`,
        [gameKey, safeLimit],
      );
      return rows.map((r) => ({
        userId: String(r.user_id),
        username: String(r.username),
        avatarId: String(r.avatar_id),
        eloRating: Number(r.elo_rating),
        wins: Number(r.wins),
        losses: Number(r.losses),
        winStreak: Number(r.win_streak),
      }));
    }

    const entries: LeaderboardEntry[] = [];
    for (const perGame of this.memStats.values()) {
      const item = perGame.get(gameKey);
      if (item) entries.push(item);
    }
    return entries.sort((a, b) => b.eloRating - a.eloRating).slice(0, safeLimit);
  }

  async getProfile(userId: string): Promise<{
    user: UserRecord | null;
    inventory: InventoryItem[];
  }> {
    if (this.pool) {
      const [uRows] = await this.pool.query<mysql.RowDataPacket[]>(
        'SELECT id, username, avatar_id, coins, preferred_lang FROM users WHERE id = ? LIMIT 1',
        [userId],
      );
      if (uRows.length === 0) return { user: null, inventory: [] };
      const r = uRows[0];
      const [invRows] = await this.pool.query<mysql.RowDataPacket[]>(
        'SELECT item_type, item_key FROM user_inventory WHERE user_id = ?',
        [userId],
      );
      return {
        user: {
          id: String(r.id),
          username: String(r.username),
          avatarId: String(r.avatar_id),
          coins: Number(r.coins),
          preferredLang: r.preferred_lang as UserRecord['preferredLang'],
        },
        inventory: invRows.map((i) => ({
          itemType: i.item_type as InventoryItem['itemType'],
          itemKey: String(i.item_key),
        })),
      };
    }

    return {
      user: this.memUsers.get(userId) ?? null,
      inventory: this.memInventory.get(userId) ?? [],
    };
  }

  async unlockInventoryItem(
    userId: string,
    itemType: InventoryItem['itemType'],
    itemKey: string,
    costCoins = 0,
  ): Promise<{ ok: boolean; coins?: number; error?: string }> {
    if (this.pool) {
      const conn = await this.pool.getConnection();
      try {
        await conn.beginTransaction();
        const [uRows] = await conn.query<mysql.RowDataPacket[]>(
          'SELECT coins FROM users WHERE id = ? FOR UPDATE',
          [userId],
        );
        if (uRows.length === 0) {
          await conn.rollback();
          return { ok: false, error: 'User not found' };
        }
        const currentCoins = Number(uRows[0].coins);
        if (costCoins > 0 && currentCoins < costCoins) {
          await conn.rollback();
          return { ok: false, error: 'Insufficient coins' };
        }
        if (costCoins > 0) {
          await conn.query('UPDATE users SET coins = coins - ? WHERE id = ?', [costCoins, userId]);
        }
        await conn.query(
          'INSERT IGNORE INTO user_inventory (user_id, item_type, item_key) VALUES (?, ?, ?)',
          [userId, itemType, itemKey],
        );
        await conn.commit();
        return { ok: true, coins: currentCoins - costCoins };
      } catch {
        await conn.rollback();
        return { ok: false, error: 'Database error' };
      } finally {
        conn.release();
      }
    }

    const user = this.memUsers.get(userId);
    if (!user) return { ok: false, error: 'User not found' };
    if (costCoins > 0 && user.coins < costCoins) return { ok: false, error: 'Insufficient coins' };
    user.coins -= costCoins;
    const list = this.memInventory.get(userId) ?? [];
    if (!list.some((i) => i.itemType === itemType && i.itemKey === itemKey)) {
      list.push({ itemType, itemKey });
      this.memInventory.set(userId, list);
    }
    return { ok: true, coins: user.coins };
  }

  async setJson(key: string, value: unknown, ttlSec = 7200): Promise<void> {
    const payload = JSON.stringify(value);
    if (this.redis && this.redis.status === 'ready') {
      await this.redis.set(key, payload, 'EX', ttlSec).catch(() => {});
    } else {
      this.memKv.set(key, payload);
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw =
      this.redis && this.redis.status === 'ready'
        ? await this.redis.get(key).catch(() => null)
        : (this.memKv.get(key) ?? null);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async cacheRoomSnapshot(roomCode: string, snapshot: unknown): Promise<void> {
    if (!this.redis || this.redis.status !== 'ready') return;
    await this.redis.setex(`room:${roomCode}`, 1800, JSON.stringify(snapshot)).catch(() => {});
  }

  async recordMatchResult(params: {
    roomCode: string;
    gameKey: UnifiedGameKey;
    mode: 'private_room' | 'casual_online' | 'ranked_online';
    config: Record<string, unknown>;
    players: { userId: string; username: string; side: string; elo: number; isBot?: boolean }[];
    winnerSide: string;
    durationSec: number;
  }): Promise<void> {
    const isBotMatch = params.players.some((p) => p.isBot);
    const humanWinner =
      params.winnerSide === 'draw'
        ? null
        : params.players.find((p) => !p.isBot && p.side === params.winnerSide);

    if (this.pool) {
      const winnerNumericId = humanWinner && /^\d+$/.test(humanWinner.userId)
        ? Number(humanWinner.userId)
        : null;
      await this.pool
        .query(
          `INSERT INTO matches (room_code, game_key, mode, config_json, player_ids_json, winner_id, is_bot_match, duration_sec)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            params.roomCode,
            params.gameKey,
            params.mode,
            JSON.stringify(params.config),
            JSON.stringify(params.players.map((p) => p.userId)),
            winnerNumericId,
            isBotMatch ? 1 : 0,
            params.durationSec,
          ],
        )
        .catch(() => {});

      for (const p of params.players) {
        if (p.isBot || !/^\d+$/.test(p.userId)) continue;
        const won = params.winnerSide !== 'draw' && p.side === params.winnerSide;
        const draw = params.winnerSide === 'draw';
        await this.pool
          .query(
            `INSERT INTO user_game_stats (user_id, game_key, elo_rating, wins, losses, draws, win_streak, best_streak)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               elo_rating = VALUES(elo_rating),
               wins = wins + VALUES(wins),
               losses = losses + VALUES(losses),
               draws = draws + VALUES(draws),
               win_streak = IF(VALUES(wins) > 0, win_streak + 1, IF(VALUES(draws) > 0, win_streak, 0)),
               best_streak = GREATEST(best_streak, IF(VALUES(wins) > 0, win_streak + 1, win_streak))`,
            [
              Number(p.userId),
              params.gameKey,
              p.elo,
              won ? 1 : 0,
              !won && !draw ? 1 : 0,
              draw ? 1 : 0,
              won ? 1 : 0,
              won ? 1 : 0,
            ],
          )
          .catch(() => {});

        if (won || draw) {
          await this.pool
            .query('UPDATE users SET coins = coins + ? WHERE id = ?', [won ? 15 : 5, Number(p.userId)])
            .catch(() => {});
        }
      }
      return;
    }

    for (const p of params.players) {
      if (p.isBot) continue;
      const won = params.winnerSide !== 'draw' && p.side === params.winnerSide;
      const perGame = this.memStats.get(p.userId) ?? new Map<UnifiedGameKey, LeaderboardEntry>();
      const prev = perGame.get(params.gameKey) ?? {
        userId: p.userId,
        username: p.username,
        avatarId: 'lotus-gold',
        eloRating: p.elo,
        wins: 0,
        losses: 0,
        winStreak: 0,
      };
      perGame.set(params.gameKey, {
        ...prev,
        eloRating: p.elo,
        wins: prev.wins + (won ? 1 : 0),
        losses: prev.losses + (!won && params.winnerSide !== 'draw' ? 1 : 0),
        winStreak: won ? prev.winStreak + 1 : params.winnerSide === 'draw' ? prev.winStreak : 0,
      });
      this.memStats.set(p.userId, perGame);
    }
  }

  async registerEarlyAccess(
    rawEmail: string,
    appSource: 'desi_race' | 'desi_brain' | 'both',
  ): Promise<{ ok: boolean; alreadyRegistered?: boolean; totalSignups?: number; message?: string; error?: string }> {
    const email = rawEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      return {
        ok: false,
        error: 'Please enter a valid email address (Gmail recommended for Play Store invite).',
      };
    }

    if (this.pool) {
      try {
        const [existingRows] = await this.pool.query<mysql.RowDataPacket[]>(
          'SELECT id FROM early_access_signups WHERE email = ? AND app_source = ? LIMIT 1',
          [email, appSource],
        );
        const alreadyRegistered = existingRows.length > 0;
        if (!alreadyRegistered) {
          await this.pool.query(
            'INSERT IGNORE INTO early_access_signups (email, app_source, platform) VALUES (?, ?, ?)',
            [email, appSource, 'android'],
          );
        }
        const [countRows] = await this.pool.query<mysql.RowDataPacket[]>(
          'SELECT COUNT(*) AS cnt FROM early_access_signups',
        );
        const totalSignups = Number(countRows[0]?.cnt ?? 1);
        return {
          ok: true,
          alreadyRegistered,
          totalSignups,
          message: alreadyRegistered
            ? 'You are already on the Early Access list!'
            : 'Welcome! You are registered as an Early User.',
        };
      } catch {
        // Fallback to memory below if MySQL schema is not migrated yet
      }
    }

    const memKey = `${email}:${appSource}`;
    const alreadyRegistered = this.memEarlyAccess.has(memKey) || this.memEarlyAccess.has(email);
    if (!alreadyRegistered) {
      this.memEarlyAccess.set(memKey, {
        email,
        appSource,
        createdAt: new Date().toISOString(),
      });
    }
    return {
      ok: true,
      alreadyRegistered,
      totalSignups: this.memEarlyAccess.size,
      message: alreadyRegistered
        ? 'You are already on the Early Access list!'
        : 'Welcome! You are registered as an Early User.',
    };
  }

  async getEarlyAccessCount(): Promise<number> {
    if (this.pool) {
      try {
        const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
          'SELECT COUNT(*) AS cnt FROM early_access_signups',
        );
        return Number(rows[0]?.cnt ?? 0);
      } catch {
        // Fallback
      }
    }
    return this.memEarlyAccess.size;
  }

  async submitUserQuery(params: {
    name?: string;
    email?: string;
    category?: string;
    message?: string;
    appSource?: string;
  }): Promise<{ ok: boolean; query?: UserQueryRecord; error?: string }> {
    const message = (params.message ?? '').trim();
    const email = (params.email ?? '').trim().toLowerCase();
    const name = (params.name ?? 'Player').trim().slice(0, 80) || 'Player';
    if (!message || message.length < 4) {
      return { ok: false, error: 'Please write your question or feedback (at least 4 characters).' };
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }

    const category: UserQueryRecord['category'] =
      params.category === 'bug' || params.category === 'feature' || params.category === 'other'
        ? params.category
        : 'feedback';
    const appSource: UserQueryRecord['appSource'] =
      params.appSource === 'desi_brain' ? 'desi_brain' : 'desi_race';

    if (this.pool) {
      try {
        const [res] = await this.pool.query<mysql.ResultSetHeader>(
          'INSERT INTO user_queries (name, email, category, message, app_source, status) VALUES (?, ?, ?, ?, ?, ?)',
          [name, email || 'anonymous', category, message.slice(0, 1200), appSource, 'open'],
        );
        const query: UserQueryRecord = {
          id: String(res.insertId),
          name,
          email: email || 'anonymous',
          category,
          message: message.slice(0, 1200),
          appSource,
          status: 'open',
          createdAt: new Date().toISOString(),
        };
        return { ok: true, query };
      } catch {
        // Fallback to memory below
      }
    }

    const query: UserQueryRecord = {
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      email: email || 'anonymous',
      category,
      message: message.slice(0, 1200),
      appSource,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    this.memQueries.unshift(query);
    return { ok: true, query };
  }

  async getAdminOverview(): Promise<{
    summary: { earlySignups: number; totalQueries: number; openQueries: number };
    earlyAccessList: EarlyAccessRecord[];
    queries: UserQueryRecord[];
  }> {
    if (this.pool) {
      try {
        const [earlyRows] = await this.pool.query<mysql.RowDataPacket[]>(
          'SELECT email, app_source AS appSource, created_at AS createdAt FROM early_access_signups ORDER BY created_at DESC LIMIT 500',
        );
        const [queryRows] = await this.pool.query<mysql.RowDataPacket[]>(
          'SELECT id, name, email, category, message, app_source AS appSource, status, created_at AS createdAt FROM user_queries ORDER BY created_at DESC LIMIT 500',
        );
        const earlyAccessList: EarlyAccessRecord[] = earlyRows.map((r) => ({
          email: String(r.email),
          appSource: (r.appSource as EarlyAccessRecord['appSource']) ?? 'desi_race',
          createdAt: new Date(r.createdAt as string | Date).toISOString(),
        }));
        const queries: UserQueryRecord[] = queryRows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          email: String(r.email),
          category: (r.category as UserQueryRecord['category']) ?? 'feedback',
          message: String(r.message),
          appSource: (r.appSource as UserQueryRecord['appSource']) ?? 'desi_race',
          status: (r.status as UserQueryRecord['status']) ?? 'open',
          createdAt: new Date(r.createdAt as string | Date).toISOString(),
        }));
        return {
          summary: {
            earlySignups: earlyAccessList.length,
            totalQueries: queries.length,
            openQueries: queries.filter((q) => q.status === 'open').length,
          },
          earlyAccessList,
          queries,
        };
      } catch {
        // Fallback to memory below
      }
    }

    const earlyAccessList = Array.from(this.memEarlyAccess.values()).reverse();
    return {
      summary: {
        earlySignups: earlyAccessList.length,
        totalQueries: this.memQueries.length,
        openQueries: this.memQueries.filter((q) => q.status === 'open').length,
      },
      earlyAccessList,
      queries: [...this.memQueries],
    };
  }

  async updateUserQueryStatus(
    id: string,
    status: 'open' | 'resolved',
  ): Promise<{ ok: boolean; query?: UserQueryRecord; error?: string }> {
    if (this.pool) {
      try {
        const numericId = Number(id);
        if (Number.isFinite(numericId)) {
          await this.pool.query('UPDATE user_queries SET status = ? WHERE id = ?', [status, numericId]);
          const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
            'SELECT id, name, email, category, message, app_source AS appSource, status, created_at AS createdAt FROM user_queries WHERE id = ? LIMIT 1',
            [numericId],
          );
          if (rows[0]) {
            const r = rows[0];
            return {
              ok: true,
              query: {
                id: String(r.id),
                name: String(r.name),
                email: String(r.email),
                category: r.category as UserQueryRecord['category'],
                message: String(r.message),
                appSource: r.appSource as UserQueryRecord['appSource'],
                status: r.status as UserQueryRecord['status'],
                createdAt: new Date(r.createdAt as string | Date).toISOString(),
              },
            };
          }
        }
      } catch {
        // Fallback
      }
    }

    const target = this.memQueries.find((q) => q.id === id);
    if (!target) {
      return { ok: false, error: 'Query not found' };
    }
    target.status = status;
    return { ok: true, query: target };
  }

  async getRaceLeaderboard(
    game: 'all' | 'ludo' | 'ashta' | 'moksha' = 'all',
    period: 'weekly' | 'all_time' = 'weekly',
  ): Promise<
    {
      rank: number;
      username: string;
      gameKey: 'ludo' | 'ashta' | 'moksha';
      badge: string;
      elo: number;
      wins: number;
      winStreak: number;
    }[]
  > {
    const badgeFor = (stats: RaceStoredStats): string => {
      if (stats.elo >= 1600) return 'Chaupar Ustad';
      if (stats.gameKey === 'ashta') return 'Ashta Master';
      if (stats.gameKey === 'moksha') return 'Moksha Seeker';
      if (stats.winStreak >= 5) return 'Galli Champion';
      return 'Express Ace';
    };

    let rows: RaceStoredStats[] = [...this.memRaceStats];

    if (this.pool) {
      try {
        const sql =
          game === 'all'
            ? `SELECT u.username, s.game_key AS gameKey, s.elo_rating AS elo, s.wins, s.win_streak AS winStreak
               FROM user_game_stats s
               JOIN users u ON u.id = s.user_id
               WHERE s.game_key IN ('ludo', 'ashta', 'moksha')
               ORDER BY s.elo_rating DESC, s.wins DESC
               LIMIT 50`
            : `SELECT u.username, s.game_key AS gameKey, s.elo_rating AS elo, s.wins, s.win_streak AS winStreak
               FROM user_game_stats s
               JOIN users u ON u.id = s.user_id
               WHERE s.game_key = ?
               ORDER BY s.elo_rating DESC, s.wins DESC
               LIMIT 50`;
        const [dbRows] = await this.pool.query<mysql.RowDataPacket[]>(
          sql,
          game === 'all' ? [] : [game],
        );
        if (dbRows.length > 0) {
          rows = dbRows.map((r) => ({
            username: String(r.username),
            gameKey:
              r.gameKey === 'ashta' || r.gameKey === 'moksha' ? r.gameKey : 'ludo',
            elo: Number(r.elo),
            wins: Number(r.wins),
            winStreak: Number(r.winStreak),
          }));
        }
      } catch {
        // Fallback to in-memory stats
      }
    }

    const filtered = game === 'all' ? rows : rows.filter((s) => s.gameKey === game);
    const multiplier = period === 'all_time' ? 1.15 : 1;
    return [...filtered]
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins)
      .slice(0, 20)
      .map((item, idx) => ({
        rank: idx + 1,
        username: item.username,
        gameKey: item.gameKey,
        badge: badgeFor(item),
        elo: Math.round(item.elo * (period === 'all_time' ? 1.03 : 1)),
        wins: Math.round(item.wins * multiplier),
        winStreak: item.winStreak,
      }));
  }

  async recordRaceMatchResult(
    username: string,
    gameKey: 'ludo' | 'ashta' | 'moksha',
    won: boolean,
  ): Promise<{ ok: true; coinsEarned: number }> {
    const cleanName = (username || 'Guest').trim().slice(0, 32) || 'Guest';
    const coinsEarned = won ? 100 : 25;

    if (this.pool) {
      try {
        const [userRows] = await this.pool.query<mysql.RowDataPacket[]>(
          'SELECT id FROM users WHERE username = ? LIMIT 1',
          [cleanName],
        );
        let userId: number;
        if (userRows[0]) {
          userId = Number(userRows[0].id);
        } else {
          const [inserted] = await this.pool.query<mysql.ResultSetHeader>(
            `INSERT INTO users (app_source, username, avatar_id, coins, preferred_lang, auth_provider)
             VALUES ('app1_race', ?, 'lotus-gold', 100, 'en', 'guest')`,
            [cleanName],
          );
          userId = Number(inserted.insertId);
        }

        await this.pool.query(
          `INSERT INTO user_game_stats (user_id, game_key, elo_rating, wins, losses, draws, win_streak, best_streak)
           VALUES (?, ?, ?, ?, ?, 0, ?, ?)
           ON DUPLICATE KEY UPDATE
             elo_rating = GREATEST(800, elo_rating + ?),
             wins = wins + ?,
             losses = losses + ?,
             win_streak = IF(?, win_streak + 1, 0),
             best_streak = GREATEST(best_streak, IF(?, win_streak + 1, win_streak))`,
          [
            userId,
            gameKey,
            won ? 1024 : 990,
            won ? 1 : 0,
            won ? 0 : 1,
            won ? 1 : 0,
            won ? 1 : 0,
            won ? 24 : -10,
            won ? 1 : 0,
            won ? 0 : 1,
            won ? 1 : 0,
            won ? 1 : 0,
          ],
        );
        await this.pool.query('UPDATE users SET coins = coins + ? WHERE id = ?', [
          coinsEarned,
          userId,
        ]);
      } catch {
        // Fallback to in-memory update below
      }
    }

    const existing = this.memRaceStats.find(
      (s) => s.username.toLowerCase() === cleanName.toLowerCase() && s.gameKey === gameKey,
    );
    if (existing) {
      existing.elo = Math.max(800, existing.elo + (won ? 24 : -10));
      if (won) {
        existing.wins += 1;
        existing.winStreak += 1;
      } else {
        existing.winStreak = 0;
      }
    } else {
      this.memRaceStats.push({
        username: cleanName,
        gameKey,
        elo: won ? 1024 : 990,
        wins: won ? 1 : 0,
        winStreak: won ? 1 : 0,
      });
    }

    return { ok: true, coinsEarned };
  }
}
