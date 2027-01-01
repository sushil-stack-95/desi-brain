import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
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

interface RaceStoredStats {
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

function badgeForRace(stats: RaceStoredStats): string {
  if (stats.elo >= 1600) return 'Chaupar Ustad';
  if (stats.gameKey === 'ashta') return 'Ashta Master';
  if (stats.gameKey === 'moksha') return 'Moksha Seeker';
  if (stats.winStreak >= 5) return 'Galli Champion';
  return 'Express Ace';
}

@Controller('api')
export class ApiController {
  private readonly raceStats: RaceStoredStats[] = [...INITIAL_RACE_STATS];

  constructor(private readonly persistence: PersistenceService) {}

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
  raceLeaderboard(
    @Query('game') game: 'all' | 'ludo' | 'ashta' | 'moksha' = 'all',
    @Query('period') period: 'weekly' | 'all_time' = 'weekly',
  ) {
    const filtered =
      game === 'all' ? this.raceStats : this.raceStats.filter((s) => s.gameKey === game);
    const multiplier = period === 'all_time' ? 1.15 : 1;
    const entries = [...filtered]
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins)
      .slice(0, 20)
      .map((item, idx) => ({
        rank: idx + 1,
        username: item.username,
        gameKey: item.gameKey,
        badge: badgeForRace(item),
        elo: Math.round(item.elo * (period === 'all_time' ? 1.03 : 1)),
        wins: Math.round(item.wins * multiplier),
        winStreak: item.winStreak,
      }));
    return { game, period, entries };
  }

  @Post('matches/record')
  recordRaceMatch(
    @Body()
    body: {
      username: string;
      gameKey: 'ludo' | 'ashta' | 'moksha';
      won: boolean;
    },
  ) {
    const name = (body?.username || 'Guest').trim().slice(0, 32);
    const gameKey =
      body?.gameKey === 'ashta' || body?.gameKey === 'moksha' ? body.gameKey : 'ludo';
    const existing = this.raceStats.find(
      (s) => s.username.toLowerCase() === name.toLowerCase() && s.gameKey === gameKey,
    );

    if (existing) {
      existing.elo = Math.max(800, existing.elo + (body?.won ? 24 : -10));
      if (body?.won) {
        existing.wins += 1;
        existing.winStreak += 1;
      } else {
        existing.winStreak = 0;
      }
    } else {
      this.raceStats.push({
        username: name,
        gameKey,
        elo: body?.won ? 1024 : 990,
        wins: body?.won ? 1 : 0,
        winStreak: body?.won ? 1 : 0,
      });
    }

    return { ok: true, coinsEarned: body?.won ? 100 : 25 };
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
    @Body()
    body: {
      email?: string;
      appSource?: 'desi_race' | 'desi_brain' | 'both';
    },
  ) {
    const appSource =
      body?.appSource === 'desi_brain' || body?.appSource === 'both'
        ? body.appSource
        : 'desi_race';
    return this.persistence.registerEarlyAccess(body?.email ?? '', appSource);
  }

  @Post('queries')
  async submitQuery(
    @Body()
    body: {
      name?: string;
      email?: string;
      category?: 'bug' | 'feature' | 'feedback' | 'other';
      message?: string;
      appSource?: 'desi_race' | 'desi_brain';
    },
  ) {
    return this.persistence.submitUserQuery(body ?? {});
  }

  @Get('admin/overview')
  async getAdminOverview(@Headers('x-admin-key') adminKey?: string) {
    const expected = process.env.ADMIN_KEY ?? 'desi-admin-123';
    if (adminKey !== expected) {
      return { ok: false, error: 'Invalid admin key' };
    }
    const overview = await this.persistence.getAdminOverview();
    return { ok: true, ...overview };
  }

  @Patch('admin/queries/:id')
  async updateQueryStatus(
    @Param('id') id: string,
    @Headers('x-admin-key') adminKey: string | undefined,
    @Body() body: { status?: 'open' | 'resolved' },
  ) {
    const expected = process.env.ADMIN_KEY ?? 'desi-admin-123';
    if (adminKey !== expected) {
      return { ok: false, error: 'Invalid admin key' };
    }
    const nextStatus = body?.status === 'resolved' ? 'resolved' : 'open';
    return this.persistence.updateUserQueryStatus(id, nextStatus);
  }
}
