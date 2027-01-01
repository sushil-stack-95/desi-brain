import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { ActiveGameConfig } from '@desi-brain/race-engine';
import type { Namespace, Socket } from 'socket.io';
import { RaceRoomService, type RaceRoomRecord } from '../rooms/race-room.service.js';

function createRaceNamespaceGateway(namespace: string) {
  @WebSocketGateway({
    namespace,
    cors: { origin: '*' },
  })
  class RaceNamespaceGateway implements OnGatewayDisconnect {
    @WebSocketServer()
    server!: Namespace;

    constructor(public readonly roomService: RaceRoomService) {}

    handleDisconnect(client: Socket) {
      const affected = this.roomService.markSocketDisconnected(client.id);
      for (const room of affected) {
        this.server.to(room.code).emit('room:updated', room);
      }
    }

    @SubscribeMessage('room:create')
    handleCreate(
      @ConnectedSocket() client: Socket,
      @MessageBody()
      payload: { playerId: string; name: string; config: ActiveGameConfig; chatEnabled?: boolean },
    ) {
      const room = this.roomService.createPrivateRoom(
        { playerId: payload.playerId, socketId: client.id, name: payload.name },
        payload.config,
        payload.chatEnabled ?? true,
      );
      void client.join(room.code);
      this.server.to(room.code).emit('room:updated', room);
      return { ok: true, room };
    }

    @SubscribeMessage('room:join')
    async handleJoin(
      @ConnectedSocket() client: Socket,
      @MessageBody() payload: { code: string; playerId: string; name: string },
    ) {
      try {
        const room = await this.roomService.joinPrivateRoom(payload.code, {
          playerId: payload.playerId,
          socketId: client.id,
          name: payload.name,
        });
        void client.join(room.code);
        this.server.to(room.code).emit('room:updated', room);
        if (room.status === 'playing' && room.state) {
          client.emit('match:state', room.state);
        }
        return { ok: true, room };
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    }

    @SubscribeMessage('room:toggle_chat')
    async handleToggleChat(
      @MessageBody() payload: { code: string; playerId: string; chatEnabled: boolean },
    ) {
      try {
        const room = await this.roomService.setChatEnabled(
          payload.code,
          payload.playerId,
          payload.chatEnabled,
        );
        this.server.to(room.code).emit('room:updated', room);
        return { ok: true, room };
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    }

    @SubscribeMessage('room:start')
    async handleStart(@MessageBody() payload: { code: string; playerId?: string }) {
      try {
        const room = await this.roomService.startRoomMatch(
          payload.code,
          payload.playerId ?? null,
          true,
        );
        this.server.to(room.code).emit('room:updated', room);
        this.server.to(room.code).emit('match:state', room.state);
        this.scheduleBotTurn(room);
        return { ok: true, room };
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    }

    @SubscribeMessage('matchmaking:join')
    handleQuickMatch(
      @ConnectedSocket() client: Socket,
      @MessageBody()
      payload: { playerId: string; name: string; preset: string; config: ActiveGameConfig },
    ) {
      const result = this.roomService.enqueueQuickMatch(
        {
          playerId: payload.playerId,
          socketId: client.id,
          name: payload.name,
          preset: payload.preset,
          config: payload.config,
        },
        (matchedRoom) => {
          for (const member of matchedRoom.members) {
            if (member.socketId) {
              this.server.in(member.socketId).socketsJoin(matchedRoom.code);
            }
          }
          this.server.to(matchedRoom.code).emit('matchmaking:matched', matchedRoom);
          this.scheduleBotTurn(matchedRoom);
        },
      );
      return { ok: true, ticketId: result.ticketId };
    }

    @SubscribeMessage('game:roll')
    async handleRoll(@MessageBody() payload: { code: string; playerId: string }) {
      try {
        const room = await this.roomService.rollDice(payload.code, payload.playerId);
        this.server.to(room.code).emit('match:state', room.state);
        this.scheduleBotTurn(room);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    }

    @SubscribeMessage('game:move')
    async handleMove(
      @MessageBody() payload: { code: string; playerId: string; tokenId: string },
    ) {
      try {
        const room = await this.roomService.moveToken(
          payload.code,
          payload.playerId,
          payload.tokenId,
        );
        this.server.to(room.code).emit('match:state', room.state);
        this.scheduleBotTurn(room);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    }

    @SubscribeMessage('room:reaction')
    async handleReaction(
      @MessageBody() payload: { code: string; playerId: string; name: string; text: string },
    ) {
      const room = await this.roomService.loadRoom(payload.code);
      if (room && !room.chatEnabled) {
        return { ok: false, error: 'Quick chat is disabled by room host' };
      }
      this.server.to(payload.code).emit('room:reaction', payload);
      return { ok: true };
    }

    scheduleBotTurn(room: RaceRoomRecord) {
      if (!room.state || room.state.phase === 'finished') return;
      const active = room.state.players[room.state.currentTurnIndex];
      if (!active.isBot) return;

      setTimeout(() => {
        void this.roomService.stepBotIfNeeded(room.code).then((updated) => {
          if (updated?.state) {
            this.server.to(updated.code).emit('match:state', updated.state);
            this.scheduleBotTurn(updated);
          }
        });
      }, 950);
    }
  }

  return RaceNamespaceGateway;
}

export const LudoGateway = createRaceNamespaceGateway('/ludo');
export const AshtaGateway = createRaceNamespaceGateway('/ashta');
export const PachisiGateway = createRaceNamespaceGateway('/pachisi');
export const MokshaGateway = createRaceNamespaceGateway('/moksha');
export const VimaanamGateway = createRaceNamespaceGateway('/vimaanam');
