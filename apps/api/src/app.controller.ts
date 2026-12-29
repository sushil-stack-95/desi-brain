import { Body, Controller, Get, Post, Query } from '@nestjs/common';

export interface LeaderboardEntry {
  rank: number;
  username: string;
  gameKey: 'all' | 'ludo' | 'ashta' | 'moksha';
  badge: string;
  elo: number;
  wins: number;
  winStreak: number;
}

interface StoredStats {
  username: string;
  gameKey: 'ludo' | 'ashta' | 'moksha';
  elo: number;
  wins: number;
  winStreak: number;
}

const INITIAL_STATS: StoredStats[] = [
  { username: 'ChauparUstad_99', gameKey: 'ludo', elo: 1640, wins: 84, winStreak: 7 },
  { username: 'GalliChampion', gameKey: 'ludo', elo: 1585, wins: 71, winStreak: 5 },
  { username: 'KaudiKing_IN', gameKey: 'ashta', elo: 1610, wins: 63, winStreak: 6 },
  { username: 'ChowkaRani', gameKey: 'ashta', elo: 1525, wins: 52, winStreak: 4 },
  { username: 'MeeraDice', gameKey: 'moksha', elo: 1540, wins: 58, winStreak: 4 },
  { username: 'HostelLudoPro', gameKey: 'ludo', elo: 1410, wins: 42, winStreak: 2 },
  { username: 'SeedhiMaster', gameKey: 'moksha', elo: 1460, wins: 39, winStreak: 3 },
];

function badgeFor(stats: StoredStats): string {
  if (stats.elo >= 1600) return 'Chaupar Ustad';
  if (stats.gameKey === 'ashta') return 'Ashta Master';
  if (stats.gameKey === 'moksha') return 'Moksha Seeker';
  if (stats.winStreak >= 5) return 'Galli Champion';
  return 'Express Ace';
}

@Controller('api')
export class AppController {
  private readonly stats: StoredStats[] = [...INITIAL_STATS];

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'desi-race-api',
      namespaces: ['/ludo', '/ashta', '/pachisi', '/moksha', '/vimaanam'],
      timestamp: new Date().toISOString(),
    };
  }

  @Get('leaderboard')
  leaderboard(
    @Query('game') game: 'all' | 'ludo' | 'ashta' | 'moksha' = 'all',
    @Query('period') period: 'weekly' | 'all_time' = 'weekly',
  ) {
    const filtered =
      game === 'all' ? this.stats : this.stats.filter((s) => s.gameKey === game);

    const multiplier = period === 'all_time' ? 1.15 : 1;
    const sorted = [...filtered]
      .sort((a, b) => b.elo - a.elo || b.wins - a.wins)
      .slice(0, 20)
      .map<LeaderboardEntry>((item, idx) => ({
        rank: idx + 1,
        username: item.username,
        gameKey: item.gameKey,
        badge: badgeFor(item),
        elo: Math.round(item.elo * (period === 'all_time' ? 1.03 : 1)),
        wins: Math.round(item.wins * multiplier),
        winStreak: item.winStreak,
      }));

    return {
      game,
      period,
      entries: sorted,
    };
  }

  @Post('matches/record')
  recordMatch(
    @Body()
    body: {
      username: string;
      gameKey: 'ludo' | 'ashta' | 'moksha';
      won: boolean;
    },
  ) {
    const name = (body.username || 'Guest').trim().slice(0, 32);
    const existing = this.stats.find(
      (s) => s.username.toLowerCase() === name.toLowerCase() && s.gameKey === body.gameKey,
    );

    if (existing) {
      existing.elo = Math.max(800, existing.elo + (body.won ? 24 : -10));
      if (body.won) {
        existing.wins += 1;
        existing.winStreak += 1;
      } else {
        existing.winStreak = 0;
      }
    } else {
      this.stats.push({
        username: name,
        gameKey: body.gameKey,
        elo: body.won ? 1024 : 990,
        wins: body.won ? 1 : 0,
        winStreak: body.won ? 1 : 0,
      });
    }

    return {
      ok: true,
      coinsEarned: body.won ? 100 : 25,
    };
  }
}
