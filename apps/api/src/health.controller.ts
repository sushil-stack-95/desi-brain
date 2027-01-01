import { Controller, Get } from '@nestjs/common';
import { GAME_ROSTER } from '@desi-brain/game-engine';
import { PersistenceService } from './persistence/persistence.service.js';

@Controller('api')
export class HealthController {
  constructor(private readonly persistence: PersistenceService) {}

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'desi-arena-unified-api',
      mysql: this.persistence.isDatabaseConnected() ? 'connected' : 'in_memory_fallback',
      redis: this.persistence.isRedisConnected() ? 'connected' : 'in_memory_fallback',
      namespaces: [
        '/chess',
        '/chaturanga-4p',
        '/navakankari',
        '/bagh-bakri',
        '/pallanguzhi',
        '/kaooa',
        '/ludo',
        '/ashta',
        '/pachisi',
        '/moksha',
        '/vimaanam',
      ],
      timestamp: new Date().toISOString(),
    };
  }

  @Get('roster')
  roster() {
    return { games: GAME_ROSTER };
  }
}
