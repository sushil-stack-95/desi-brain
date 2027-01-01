import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { GameKey } from '@desi-brain/game-engine';
import type { Server, Socket } from 'socket.io';
import { PersistenceService } from '../persistence/persistence.service.js';
import { RoomService } from '../rooms/room.service.js';

function resolveSocketIdentity(
  persistence: PersistenceService,
  client: Socket,
  payload: { token?: string; userId?: string; username?: string },
  fallbackName: string,
) {
  const verified = payload?.token ? persistence.verifyToken(payload.token) : null;
  if (verified) return verified;
  return {
    userId: typeof payload?.userId === 'string' && payload.userId ? payload.userId : client.id,
    username:
      typeof payload?.username === 'string' && payload.username
        ? payload.username.slice(0, 32)
        : fallbackName,
  };
}

function createNamespaceGateway(namespace: string, gameKey: GameKey) {
  @WebSocketGateway({ namespace, cors: { origin: '*' } })
  class GameNamespaceGateway implements OnGatewayDisconnect {
    @WebSocketServer()
    server!: Server;

    constructor(
      public readonly rooms: RoomService,
      public readonly persistence: PersistenceService,
    ) {}

    handleDisconnect(client: Socket): void {
      const affected = this.rooms.handlePlayerDisconnect(client.id);
      for (const room of affected) {
        this.server.to(room.roomCode).emit('room:player_disconnected', {
          roomCode: room.roomCode,
          remainingPlayers: room.players,
        });
      }
    }

    @SubscribeMessage('room:create')
    handleCreate(
      @ConnectedSocket() client: Socket,
      @MessageBody()
      payload: { token?: string; userId?: string; username?: string; elo?: number; config?: Record<string, unknown> },
    ) {
      const identity = resolveSocketIdentity(this.persistence, client, payload, 'Player 1');
      const room = this.rooms.createRoom(
        gameKey,
        {
          socketId: client.id,
          userId: identity.userId,
          username: identity.username,
          elo: typeof payload?.elo === 'number' && Number.isFinite(payload.elo) ? payload.elo : 1200,
        },
        'private_room',
        payload?.config ?? {},
      );
      client.join(room.roomCode);
      return { ok: true, room };
    }

    @SubscribeMessage('room:join')
    handleJoin(
      @ConnectedSocket() client: Socket,
      @MessageBody() payload: { token?: string; roomCode?: string; userId?: string; username?: string; elo?: number },
    ) {
      if (typeof payload?.roomCode !== 'string' || !payload.roomCode.trim()) {
        return { ok: false, error: 'Room code is required' };
      }
      const identity = resolveSocketIdentity(this.persistence, client, payload, 'Player 2');
      const room = this.rooms.joinRoom(payload.roomCode, {
        socketId: client.id,
        userId: identity.userId,
        username: identity.username,
        elo: typeof payload?.elo === 'number' && Number.isFinite(payload.elo) ? payload.elo : 1200,
      });
      if (!room) return { ok: false, error: 'Room not found or full' };
      client.join(room.roomCode);
      this.server.to(room.roomCode).emit('room:updated', room);
      return { ok: true, room };
    }

    @SubscribeMessage('matchmaking:join')
    handleMatchmaking(
      @ConnectedSocket() client: Socket,
      @MessageBody()
      payload: {
        token?: string;
        userId?: string;
        username?: string;
        elo?: number;
        ranked?: boolean;
        config?: Record<string, unknown>;
      },
    ) {
      const identity = resolveSocketIdentity(this.persistence, client, payload, 'Challenger');
      this.rooms.enqueueMatchmaking(
        {
          socketId: client.id,
          userId: identity.userId,
          username: identity.username,
          elo: typeof payload?.elo === 'number' && Number.isFinite(payload.elo) ? payload.elo : 1200,
          gameKey,
          ranked: Boolean(payload?.ranked),
          config: payload?.config ?? {},
        },
        (room, matchedWithBot) => {
          for (const p of room.players) {
            if (!p.isBot) {
              this.server.in(p.socketId).socketsJoin(room.roomCode);
            }
          }
          this.server.to(room.roomCode).emit('matchmaking:matched', { room, matchedWithBot });
        },
      );
      return { ok: true, status: 'searching' };
    }

    @SubscribeMessage('game:move')
    handleMove(
      @ConnectedSocket() client: Socket,
      @MessageBody() payload: { roomCode?: string; move?: unknown },
    ) {
      const res = this.rooms.applyMove(payload?.roomCode, client.id, payload?.move);
      if (!res.valid || !res.room) return { ok: false, error: res.error };
      this.server.to(res.room.roomCode).emit('game:state', {
        state: res.room.state,
        eloUpdate: res.eloUpdate,
      });
      return { ok: true };
    }

    @SubscribeMessage('game:rematch_swap')
    handleRematch(
      @ConnectedSocket() client: Socket,
      @MessageBody() payload: { roomCode?: string },
    ) {
      const res = this.rooms.rematchAndSwap(payload?.roomCode, client.id);
      if (!res.ok || !res.room) return { ok: false, error: res.error ?? 'Cannot rematch' };
      this.server.to(res.room.roomCode).emit('room:updated', res.room);
      return { ok: true };
    }
  }
  return GameNamespaceGateway;
}

export const ChessGateway = createNamespaceGateway('/chess', 'chess');
export const NavakankariGateway = createNamespaceGateway('/navakankari', 'navakankari');
export const BaghBakriGateway = createNamespaceGateway('/bagh-bakri', 'bagh_bakri');
export const PallanguzhiGateway = createNamespaceGateway('/pallanguzhi', 'pallanguzhi');
export const KaooaGateway = createNamespaceGateway('/kaooa', 'kaooa');
export const Chaturanga4PGateway = createNamespaceGateway('/chaturanga-4p', 'chaturanga_4p');
