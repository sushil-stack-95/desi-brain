import { Injectable, OnModuleDestroy, Optional } from '@nestjs/common';
import {
  applyBaghBakriMove,
  applyChaturangaMove,
  applyChessMove,
  applyKaooaMove,
  applyNavakankariMove,
  applyPallanguzhiMove,
  calculateElo,
  createBaghBakriState,
  createChaturangaState,
  createChessState,
  createKaooaState,
  createNavakankariState,
  createPallanguzhiState,
  getBaghBakriBotMove,
  getChaturangaBotMove,
  getChessBotMove,
  getKaooaBotMove,
  getNavakankariBotMove,
  getPallanguzhiBotMove,
  type BotDifficulty,
  type ChaturangaMode,
  type GameKey,
  type NavakankariVariant,
  type BaghBakriVariant,
} from '@desi-brain/game-engine';
import { PersistenceService } from '../persistence/persistence.service.js';

export interface RoomPlayer {
  socketId: string;
  userId: string;
  username: string;
  elo: number;
  side: string;
  isBot?: boolean;
}

export interface ArenaRoom {
  roomCode: string;
  gameKey: GameKey;
  mode: 'private_room' | 'casual_online' | 'ranked_online';
  config: Record<string, unknown>;
  maxPlayers: number;
  players: RoomPlayer[];
  state: unknown;
  createdAt: number;
  updatedAt: number;
  botDifficulty: BotDifficulty;
}

interface QueueEntry {
  socketId: string;
  userId: string;
  username: string;
  elo: number;
  gameKey: GameKey;
  ranked: boolean;
  config: Record<string, unknown>;
  configKey: string;
  timer: NodeJS.Timeout;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function sanitizeConfig(gameKey: GameKey, raw: unknown): Record<string, unknown> {
  const cfg = isPlainObject(raw) ? raw : {};
  switch (gameKey) {
    case 'navakankari': {
      const variant: NavakankariVariant =
        cfg.variant === '6mens' || cfg.variant === '12mens' ? cfg.variant : '9mens';
      const flyingRule = typeof cfg.flyingRule === 'boolean' ? cfg.flyingRule : true;
      return { variant, flyingRule };
    }
    case 'bagh_bakri': {
      const variant: BaghBakriVariant = cfg.variant === 'mini' ? 'mini' : 'standard';
      return { variant };
    }
    case 'pallanguzhi': {
      const pitsPerRow = cfg.pitsPerRow === 5 ? 5 : 7;
      const seedsPerPit = cfg.seedsPerPit === 4 || cfg.seedsPerPit === 6 ? cfg.seedsPerPit : 5;
      const direction = cfg.direction === 'cw' ? 'cw' : 'ccw';
      return { pitsPerRow, seedsPerPit, direction };
    }
    case 'chaturanga_4p': {
      const mode: ChaturangaMode = cfg.mode === '4p_2v2' ? '4p_2v2' : '4p_ffa';
      return { mode };
    }
    default:
      return {};
  }
}

@Injectable()
export class RoomService implements OnModuleDestroy {
  private readonly rooms = new Map<string, ArenaRoom>();
  private readonly queue = new Map<string, QueueEntry>();
  private readonly ROOM_TTL_MS = 30 * 60 * 1000;

  constructor(@Optional() private readonly persistence?: PersistenceService) {}

  onModuleDestroy(): void {
    for (const entry of this.queue.values()) {
      clearTimeout(entry.timer);
    }
    this.queue.clear();
    this.rooms.clear();
  }

  private pruneExpiredRooms(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const emptyHumans = room.players.every((p) => p.isBot);
      if (emptyHumans || now - room.updatedAt > this.ROOM_TTL_MS) {
        this.rooms.delete(code);
      }
    }
  }

  private generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
    } while (this.rooms.has(code));
    return code;
  }

  private createInitialState(gameKey: GameKey, config: Record<string, unknown>): unknown {
    switch (gameKey) {
      case 'kaooa':
        return createKaooaState();
      case 'navakankari':
        return createNavakankariState({
          variant: (config.variant as NavakankariVariant) ?? '9mens',
          flyingRule: (config.flyingRule as boolean) ?? true,
        });
      case 'bagh_bakri':
        return createBaghBakriState({
          variant: (config.variant as BaghBakriVariant) ?? 'standard',
        });
      case 'pallanguzhi':
        return createPallanguzhiState({
          pitsPerRow: (config.pitsPerRow as 5 | 7) ?? 7,
          seedsPerPit: (config.seedsPerPit as 4 | 5 | 6) ?? 5,
          direction: (config.direction as 'cw' | 'ccw') ?? 'ccw',
        });
      case 'chaturanga_4p':
        return createChaturangaState((config.mode as ChaturangaMode) ?? '4p_ffa');
      case 'chess':
      default:
        return createChessState();
    }
  }

  private getSides(gameKey: GameKey): string[] {
    switch (gameKey) {
      case 'kaooa':
        return ['crows', 'vulture'];
      case 'bagh_bakri':
        return ['goat', 'tiger'];
      case 'chess':
        return ['w', 'b'];
      case 'chaturanga_4p':
        return ['red', 'green', 'yellow', 'blue'];
      default:
        return ['p1', 'p2'];
    }
  }

  createRoom(
    gameKey: GameKey,
    host: Omit<RoomPlayer, 'side'>,
    mode: ArenaRoom['mode'] = 'private_room',
    rawConfig: unknown = {},
  ): ArenaRoom {
    this.pruneExpiredRooms();
    const roomCode = this.generateCode();
    const config = sanitizeConfig(gameKey, rawConfig);
    const sides = this.getSides(gameKey);
    const now = Date.now();
    const room: ArenaRoom = {
      roomCode,
      gameKey,
      mode,
      config,
      maxPlayers: sides.length,
      players: [{ ...host, side: sides[0] }],
      state: this.createInitialState(gameKey, config),
      createdAt: now,
      updatedAt: now,
      botDifficulty: 'medium',
    };
    this.rooms.set(roomCode, room);
    return room;
  }

  joinRoom(roomCode: unknown, guest: Omit<RoomPlayer, 'side'>): ArenaRoom | null {
    if (typeof roomCode !== 'string' || !roomCode.trim()) return null;
    const room = this.rooms.get(roomCode.trim().toUpperCase());
    if (!room) return null;
    if (room.players.some((p) => p.socketId === guest.socketId || p.userId === guest.userId)) {
      return room;
    }
    if (room.players.length >= room.maxPlayers) return null;
    const sides = this.getSides(room.gameKey);
    const nextSide = sides[room.players.length];
    if (!nextSide) return null;
    room.players.push({ ...guest, side: nextSide });
    room.updatedAt = Date.now();
    return room;
  }

  getRoom(roomCode: unknown): ArenaRoom | undefined {
    if (typeof roomCode !== 'string' || !roomCode.trim()) return undefined;
    return this.rooms.get(roomCode.trim().toUpperCase());
  }

  /**
   * 5–10 second auto-bot fallback queue (7s default) for seamless low-traffic matchmaking.
   */
  enqueueMatchmaking(
    entry: Omit<QueueEntry, 'timer' | 'configKey'>,
    onMatched: (room: ArenaRoom, matchedWithBot: boolean) => void,
    fallbackDelayMs = 7000,
  ): void {
    // Prevent duplicate queue timers for the same socket
    this.cancelMatchmaking(entry.socketId);

    const config = sanitizeConfig(entry.gameKey, entry.config);
    const configKey = JSON.stringify(config);

    const existingOpponent = Array.from(this.queue.values()).find(
      (q) =>
        q.gameKey === entry.gameKey &&
        q.ranked === entry.ranked &&
        q.configKey === configKey &&
        q.socketId !== entry.socketId &&
        q.userId !== entry.userId,
    );

    if (existingOpponent) {
      clearTimeout(existingOpponent.timer);
      this.queue.delete(existingOpponent.socketId);

      const mode = entry.ranked ? 'ranked_online' : 'casual_online';
      const room = this.createRoom(entry.gameKey, existingOpponent, mode, existingOpponent.config);
      this.joinRoom(room.roomCode, entry);

      // In 4-player Chaturanga, fill remaining 2 seats with bots so match starts immediately
      if (room.maxPlayers > 2) {
        const sides = this.getSides(room.gameKey);
        for (let i = room.players.length; i < room.maxPlayers; i++) {
          room.players.push({
            socketId: `BOT-${i}`,
            userId: `bot-chatur-${i}`,
            username: `ChaturBot ${i}`,
            elo: 1200,
            side: sides[i],
            isBot: true,
          });
        }
      }

      onMatched(room, false);
      return;
    }

    const timer = setTimeout(() => {
      this.queue.delete(entry.socketId);
      const mode = entry.ranked ? 'ranked_online' : 'casual_online';
      const room = this.createRoom(entry.gameKey, entry, mode, config);
      const sides = this.getSides(entry.gameKey);
      for (let i = 1; i < sides.length; i++) {
        room.players.push({
          socketId: `BOT-${i}`,
          userId: `bot-chatur-${i}`,
          username: sides.length > 2 ? `ChaturBot ${i}` : 'ChaturBot',
          elo: entry.elo,
          side: sides[i],
          isBot: true,
        });
      }
      onMatched(room, true);
    }, fallbackDelayMs);

    this.queue.set(entry.socketId, { ...entry, config, configKey, timer });
  }

  cancelMatchmaking(socketId: string): void {
    const entry = this.queue.get(socketId);
    if (entry) {
      clearTimeout(entry.timer);
      this.queue.delete(socketId);
    }
  }

  handlePlayerDisconnect(socketId: string): ArenaRoom[] {
    this.cancelMatchmaking(socketId);
    const affected: ArenaRoom[] = [];
    for (const [code, room] of this.rooms.entries()) {
      const idx = room.players.findIndex((p) => p.socketId === socketId);
      if (idx === -1) continue;
      room.players.splice(idx, 1);
      room.updatedAt = Date.now();
      if (room.players.every((p) => p.isBot)) {
        this.rooms.delete(code);
      } else {
        affected.push(room);
      }
    }
    return affected;
  }

  applyMove(
    roomCode: unknown,
    socketId: string,
    move: unknown,
  ): { valid: boolean; room?: ArenaRoom; error?: string; eloUpdate?: ReturnType<typeof calculateElo> } {
    const room = this.getRoom(roomCode);
    if (!room) return { valid: false, error: 'Room not found' };
    if (!isPlainObject(move)) return { valid: false, error: 'Invalid move payload' };

    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return { valid: false, error: 'Player not in room' };

    const currentTurn = (room.state as { turn: string }).turn;
    if (player.side !== currentTurn) {
      return { valid: false, error: 'Not your turn' };
    }

    const res = this.dispatchEngineMove(room.gameKey, room.state, move);
    if (!res.valid) return { valid: false, error: res.error };

    room.state = res.state;
    room.updatedAt = Date.now();

    // Advance any sequential bot turns (supports both 2P fallback and 4P Chaturanga bot seats)
    for (let guard = 0; guard < 4; guard++) {
      const stateObj = room.state as { winner: string | null; turn: string };
      if (stateObj.winner) break;
      const botTurnPlayer = room.players.find((p) => p.isBot && p.side === stateObj.turn);
      if (!botTurnPlayer) break;
      const botMove = this.dispatchBotMove(room.gameKey, room.state, room.botDifficulty);
      if (!botMove) break;
      const botRes = this.dispatchEngineMove(room.gameKey, room.state, botMove);
      if (!botRes.valid) break;
      room.state = botRes.state;
    }

    const finalState = room.state as { winner: string | null };
    const hasBot = room.players.some((p) => p.isBot);
    let eloUpdate: ReturnType<typeof calculateElo> | undefined;

    // Never award ranked Elo against fallback bots
    if (finalState.winner && !hasBot && room.mode === 'ranked_online' && room.players.length === 2) {
      const [p1, p2] = room.players;
      const score1: 0 | 0.5 | 1 =
        finalState.winner === 'draw' ? 0.5 : finalState.winner === p1.side ? 1 : 0;
      eloUpdate = calculateElo(p1.elo, p2.elo, score1);
      p1.elo = eloUpdate.newRatingA;
      p2.elo = eloUpdate.newRatingB;
    }

    if (this.persistence) {
      void this.persistence.cacheRoomSnapshot(room.roomCode, {
        gameKey: room.gameKey,
        mode: room.mode,
        updatedAt: room.updatedAt,
      });
      if (finalState.winner) {
        void this.persistence.recordMatchResult({
          roomCode: room.roomCode,
          gameKey: room.gameKey,
          mode: room.mode,
          config: room.config,
          players: room.players,
          winnerSide: finalState.winner,
          durationSec: Math.max(1, Math.round((Date.now() - room.createdAt) / 1000)),
        });
      }
    }

    return { valid: true, room, eloUpdate };
  }

  rematchAndSwap(roomCode: unknown, requesterSocketId: string): { ok: boolean; room?: ArenaRoom; error?: string } {
    const room = this.getRoom(roomCode);
    if (!room) return { ok: false, error: 'Room not found' };
    if (!room.players.some((p) => p.socketId === requesterSocketId)) {
      return { ok: false, error: 'Not a member of this room' };
    }
    const stateObj = room.state as { winner: string | null };
    if (!stateObj.winner) {
      return { ok: false, error: 'Match is still in progress' };
    }
    if (room.players.length < 2) {
      return { ok: false, error: 'Need at least 2 players to rematch' };
    }
    const sides = this.getSides(room.gameKey);
    // Rotate player seat assignments clockwise
    const rotated = [...room.players.slice(1), room.players[0]];
    room.players = rotated.map((p, idx) => ({ ...p, side: sides[idx] }));
    room.state = this.createInitialState(room.gameKey, room.config);
    room.updatedAt = Date.now();
    return { ok: true, room };
  }

  private dispatchEngineMove(gameKey: GameKey, state: unknown, move: unknown) {
    if (!isPlainObject(move)) {
      return { valid: false, state, error: 'Invalid move payload' };
    }
    try {
      switch (gameKey) {
        case 'kaooa':
          return applyKaooaMove(state as never, move as never);
        case 'navakankari':
          return applyNavakankariMove(state as never, move as never);
        case 'bagh_bakri':
          return applyBaghBakriMove(state as never, move as never);
        case 'pallanguzhi':
          return applyPallanguzhiMove(state as never, move as never);
        case 'chaturanga_4p': {
          const from = move.from;
          const to = move.to;
          if (!isPlainObject(from) || !isPlainObject(to)) {
            return { valid: false, state, error: 'Invalid Chaturanga move coordinates' };
          }
          return applyChaturangaMove(state as never, move as never);
        }
        case 'chess':
        default:
          return applyChessMove(state as never, move as never);
      }
    } catch {
      return { valid: false, state, error: 'Malformed move payload' };
    }
  }

  private dispatchBotMove(gameKey: GameKey, state: unknown, diff: BotDifficulty) {
    switch (gameKey) {
      case 'kaooa':
        return getKaooaBotMove(state as never, diff);
      case 'navakankari':
        return getNavakankariBotMove(state as never, diff);
      case 'bagh_bakri':
        return getBaghBakriBotMove(state as never, diff);
      case 'pallanguzhi':
        return getPallanguzhiBotMove(state as never, diff);
      case 'chaturanga_4p':
        return getChaturangaBotMove(state as never, diff);
      case 'chess':
      default:
        return getChessBotMove(state as never, diff);
    }
  }
}
