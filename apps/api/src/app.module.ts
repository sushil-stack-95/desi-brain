import { Module } from '@nestjs/common';
import { ApiController } from './api.controller.js';
import {
  BaghBakriGateway,
  Chaturanga4PGateway,
  ChessGateway,
  KaooaGateway,
  NavakankariGateway,
  PallanguzhiGateway,
} from './gateways/arena.gateway.js';
import {
  AshtaGateway,
  LudoGateway,
  MokshaGateway,
  PachisiGateway,
  VimaanamGateway,
} from './gateways/race.gateways.js';
import { HealthController } from './health.controller.js';
import { PersistenceService } from './persistence/persistence.service.js';
import { RaceRoomService } from './rooms/race-room.service.js';
import { RoomService } from './rooms/room.service.js';

@Module({
  controllers: [HealthController, ApiController],
  providers: [
    PersistenceService,
    RoomService,
    RaceRoomService,
    ChessGateway,
    Chaturanga4PGateway,
    NavakankariGateway,
    BaghBakriGateway,
    PallanguzhiGateway,
    KaooaGateway,
    LudoGateway,
    AshtaGateway,
    PachisiGateway,
    MokshaGateway,
    VimaanamGateway,
  ],
})
export class AppModule {}
