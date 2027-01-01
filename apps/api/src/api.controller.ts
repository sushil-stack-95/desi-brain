import { timingSafeEqual } from 'node:crypto';
import { Body, Controller, Get, Headers, Ip, Param, Patch, Post, Query } from '@nestjs/common';
import {
  PersistenceService,
  type InventoryItem,
  type UnifiedGameKey,
} from './persistence/persistence.service.js';

const VALID_GAMES = new Set<UnifiedGameKey>([
  'kaooa',
  'navakankari',
  'bagh_bakri',
  'pallanguzhi',
  'chess',
  'chaturanga_4p',
  'ludo',
  'ashta',
  'moksha',
  'pachisi',
  'vimaanam',
]);

@Controller('api')
export class ApiController {
  private readonly rateBuckets = new Map<string, number[]>();

  constructor(private readonly persistence: PersistenceService) {}

  private checkRateLimit(bucketKey: string, maxRequests: number, windowMs = 60_000): boolean {
    const now = Date.now();
    const hits = (this.rateBuckets.get(bucketKey) ?? []).filter((t) => now - t < windowMs);
    if (hits.length >= maxRequests) {
      this.rateBuckets.set(bucketKey, hits);
      return false;
    }
    hits.push(now);
    this.rateBuckets.set(bucketKey, hits);
    return true;
  }

  private verifyAdminKey(adminKey?: string): { ok: true } | { ok: false; error: string } {
    const configured = process.env.ADMIN_KEY;
    if (!configured && process.env.NODE_ENV === 'production') {
      return { ok: false, error: 'ADMIN_KEY is not configured on the server' };
    }
    const expected = configured ?? 'desi-admin-123';
    if (!adminKey) {
      return { ok: false, error: 'Invalid admin key' };
    }
    const a = Buffer.from(adminKey);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return { ok: false, error: 'Invalid admin key' };
    }
    return { ok: true };
  }

  @Post('auth/guest')
  async createGuest(
    @Body() body: { username?: string; preferredLang?: 'en' | 'hinglish' | 'hi' },
  ) {
    const lang =
      body?.preferredLang === 'hinglish' || body?.preferredLang === 'hi'
        ? body.preferredLang
        : 'en';
    const res = await this.persistence.createOrLoadGuest(body?.username, lang);
    return { ok: true, ...res };
  }

  // Specific route declared BEFORE :gameKey wildcard route
  @Get('leaderboard/race')
  async raceLeaderboard(
    @Query('game') game: 'all' | 'ludo' | 'ashta' | 'moksha' = 'all',
    @Query('period') period: 'weekly' | 'all_time' = 'weekly',
  ) {
    const safeGame = game === 'ludo' || game === 'ashta' || game === 'moksha' ? game : 'all';
    const safePeriod = period === 'all_time' ? 'all_time' : 'weekly';
    const entries = await this.persistence.getRaceLeaderboard(safeGame, safePeriod);
    return { game: safeGame, period: safePeriod, entries };
  }

  @Post('matches/record')
  async recordRaceMatch(
    @Body()
    body: {
      username: string;
      gameKey: 'ludo' | 'ashta' | 'moksha';
      won: boolean;
    },
  ) {
    const gameKey =
      body?.gameKey === 'ashta' || body?.gameKey === 'moksha' ? body.gameKey : 'ludo';
    return this.persistence.recordRaceMatchResult(body?.username, gameKey, Boolean(body?.won));
  }

  @Get('leaderboard/:gameKey')
  async leaderboard(
    @Param('gameKey') gameKey: string,
    @Query('limit') limit?: string,
  ) {
    const safeKey: UnifiedGameKey = VALID_GAMES.has(gameKey as UnifiedGameKey)
      ? (gameKey as UnifiedGameKey)
      : 'kaooa';
    const entries = await this.persistence.getLeaderboard(safeKey, Number(limit ?? 20));
    return { gameKey: safeKey, entries };
  }

  @Get('profile/:userId')
  async profile(@Param('userId') userId: string) {
    return this.persistence.getProfile(userId);
  }

  @Post('inventory/unlock')
  async unlock(
    @Body()
    body: {
      token?: string;
      userId?: string;
      itemType?: InventoryItem['itemType'];
      itemKey?: string;
      costCoins?: number;
    },
  ) {
    const verified = body?.token ? this.persistence.verifyToken(body.token) : null;
    const uid = verified?.userId ?? body?.userId;
    if (!uid || !body?.itemType || !body?.itemKey) {
      return { ok: false, error: 'Missing required fields' };
    }
    return this.persistence.unlockInventoryItem(
      uid,
      body.itemType,
      body.itemKey,
      Math.max(0, Number(body.costCoins ?? 0)),
    );
  }

  @Get('early-access')
  async getEarlyAccessSummary() {
    const totalSignups = await this.persistence.getEarlyAccessCount();
    return { totalSignups };
  }

  @Post('early-access')
  async registerEarlyAccess(
    @Ip() ip: string,
    @Headers('x-forwarded-for') forwardedFor: string | undefined,
    @Body()
    body: {
      email?: string;
      appSource?: 'desi_race' | 'desi_brain' | 'both';
    },
  ) {
    const clientIp = (forwardedFor?.split(',')[0]?.trim() || ip || 'unknown').slice(0, 64);
    if (!this.checkRateLimit(`early:${clientIp}`, 10, 60_000)) {
      return { ok: false, error: 'Too many requests. Please wait a minute and try again.' };
    }
    const appSource =
      body?.appSource === 'desi_brain' || body?.appSource === 'both'
        ? body.appSource
        : 'desi_race';
    return this.persistence.registerEarlyAccess(body?.email ?? '', appSource);
  }

  @Post('queries')
  async submitQuery(
    @Ip() ip: string,
    @Headers('x-forwarded-for') forwardedFor: string | undefined,
    @Body()
    body: {
      name?: string;
      email?: string;
      category?: 'bug' | 'feature' | 'feedback' | 'other';
      message?: string;
      appSource?: 'desi_race' | 'desi_brain';
    },
  ) {
    const clientIp = (forwardedFor?.split(',')[0]?.trim() || ip || 'unknown').slice(0, 64);
    if (!this.checkRateLimit(`query:${clientIp}`, 6, 60_000)) {
      return { ok: false, error: 'Too many submissions. Please wait a minute and try again.' };
    }
    return this.persistence.submitUserQuery(body ?? {});
  }

  @Get('admin/overview')
  async getAdminOverview(@Headers('x-admin-key') adminKey?: string) {
    const auth = this.verifyAdminKey(adminKey);
    if (!auth.ok) return auth;
    const overview = await this.persistence.getAdminOverview();
    return { ok: true, ...overview };
  }

  @Patch('admin/queries/:id')
  async updateQueryStatus(
    @Param('id') id: string,
    @Headers('x-admin-key') adminKey: string | undefined,
    @Body() body: { status?: 'open' | 'resolved' },
  ) {
    const auth = this.verifyAdminKey(adminKey);
    if (!auth.ok) return auth;
    const nextStatus = body?.status === 'resolved' ? 'resolved' : 'open';
    return this.persistence.updateUserQueryStatus(id, nextStatus);
  }
}
