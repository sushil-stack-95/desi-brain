import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import {
  AshtaGateway,
  LudoGateway,
  MokshaGateway,
  PachisiGateway,
  VimaanamGateway,
} from './gateways/game.gateways.js';
import { RoomService } from './rooms/room.service.js';
import { StateStoreService } from './store/state-store.service.js';

@Module({
  controllers: [AppController],
  providers: [
    StateStoreService,
    RoomService,
    LudoGateway,
    AshtaGateway,
    PachisiGateway,
    MokshaGateway,
    VimaanamGateway,
  ],
})
export class AppModule {}
