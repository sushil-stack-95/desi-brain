import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import {
  type ActiveGameConfig,
  applyTurnMove,
  chooseBotMove,
  createMatchState,
  type PlayerSetup,
  rollForCurrentTurn,
  type UnifiedGameState,
} from '@desi-brain/race-engine';
import { PersistenceService } from '../persistence/persistence.service.js';

export interface RaceRoomMember {
  playerId: string;
  socketId: string | null;
  name: string;
  isBot: boolean;
  connected: boolean;
}

export interface RaceRoomRecord {
  code: string;
  hostPlayerId: string;
  chatEnabled: boolean;
  config: ActiveGameConfig;
  status: 'lobby' | 'playing' | 'finished';
  members: RaceRoomMember[];
  state: UnifiedGameState | null;
  createdAt: number;
}

export interface RaceMatchmakingTicket {
  ticketId: string;
  playerId: string;
  socketId: string;
  name: string;
  preset: string;
  config: ActiveGameConfig;
  joinedAt: number;
}

const BOT_NAMES = ['Chacha Bot', 'Rani Bot', 'Karan Bot', 'Naina Bot', 'Vikram Bot'];

@Injectable()
export class RaceRoomService implements OnModuleDestroy {
  private readonly logger = new Logger(RaceRoomService.name);
  private readonly rooms = new Map<string, RaceRoomRecord>();
  private readonly queues = new Map<string, RaceMatchmakingTicket[]>();
  private readonly timers = new Set<NodeJS.Timeout>();

  constructor(private readonly persistence: PersistenceService) {}

  onModuleDestroy(): void {
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.queues.clear();
    this.rooms.clear();
  }

  createPrivateRoom(
    host: { playerId: string; socketId: string; name: string },
    config: ActiveGameConfig,
    chatEnabled = true,
  ): RaceRoomRecord {
    const code = this.generateRoomCode();
    const room: RaceRoomRecord = {
      code,
      hostPlayerId: host.playerId,
      chatEnabled,
      config,
      status: 'lobby',
      members: [
        {
          playerId: host.playerId,
          socketId: host.socketId,
          name: host.name,
          isBot: false,
          connected: true,
        },
      ],
      state: null,
      createdAt: Date.now(),
    };
    this.rooms.set(code, room);
    void this.persistence.setJson(`race_room:${code}`, room);
    return room;
  }

  async joinPrivateRoom(
    code: string,
    player: { playerId: string; socketId: string; name: string },
  ): Promise<RaceRoomRecord> {
    const normalized = code.trim().toUpperCase();
    const room = await this.loadRoom(normalized);
    if (!room) {
      throw new Error('Room not found');
    }

    // Allow reconnect if player was already part of this room (even mid-match)
    const existing = room.members.find((m) => m.playerId === player.playerId);
    if (existing) {
      existing.socketId = player.socketId;
      existing.name = player.name;
      existing.connected = true;
      void this.persistence.setJson(`race_room:${normalized}`, room);
      return room;
    }

    if (room.status !== 'lobby') {
      throw new Error('Match already started');
    }

    if (room.members.length >= room.config.playerCount) {
      throw new Error('Room is full');
    }

    room.members.push({
      playerId: player.playerId,
      socketId: player.socketId,
      name: player.name,
      isBot: false,
      connected: true,
    });
    void this.persistence.setJson(`race_room:${normalized}`, room);
    return room;
  }

  async setChatEnabled(code: string, requesterId: string, chatEnabled: boolean): Promise<RaceRoomRecord> {
    const room = await this.loadRoom(code);
    if (!room) throw new Error('Room not found');
    if (room.hostPlayerId !== requesterId) {
      throw new Error('Only the room host can change room controls');
    }
    room.chatEnabled = chatEnabled;
    void this.persistence.setJson(`race_room:${room.code}`, room);
    return room;
  }

  async startRoomMatch(
    code: string,
    requesterId: string | null,
    fillMissingWithBots = true,
  ): Promise<RaceRoomRecord> {
    const room = await this.loadRoom(code);
    if (!room) throw new Error('Room not found');

    if (requesterId && room.hostPlayerId !== requesterId) {
      throw new Error('Only the room host can start the match');
    }

    const setups: PlayerSetup[] = room.members.map((m) => ({
      id: m.playerId,
      name: m.name,
      isBot: m.isBot,
    }));

    if (fillMissingWithBots) {
      let botIdx = 0;
      while (setups.length < room.config.playerCount) {
        setups.push({
          id: `bot_${room.code}_${botIdx}`,
          name: BOT_NAMES[botIdx % BOT_NAMES.length],
          isBot: true,
          botDifficulty: 'medium',
        });
        botIdx++;
      }
    }

    room.status = 'playing';
    room.state = createMatchState(`match_${room.code}_${Date.now()}`, setups, room.config);
    void this.persistence.setJson(`race_room:${room.code}`, room);
    return room;
  }

  async loadRoom(code: string): Promise<RaceRoomRecord | undefined> {
    const normalized = code.trim().toUpperCase();
    const cached = this.rooms.get(normalized);
    if (cached) return cached;

    const stored = await this.persistence.getJson<RaceRoomRecord>(`race_room:${normalized}`);
    if (stored) {
      this.rooms.set(normalized, stored);
      return stored;
    }
    return undefined;
  }

  markSocketDisconnected(socketId: string): RaceRoomRecord[] {
    const updated: RaceRoomRecord[] = [];
    for (const room of this.rooms.values()) {
      const member = room.members.find((m) => m.socketId === socketId);
      if (member) {
        member.connected = false;
        void this.persistence.setJson(`race_room:${room.code}`, room);
        updated.push(room);
      }
    }
    return updated;
  }

  enqueueQuickMatch(
    ticket: Omit<RaceMatchmakingTicket, 'ticketId' | 'joinedAt'>,
    onMatched: (room: RaceRoomRecord) => void,
  ): { ticketId: string; immediateRoom?: RaceRoomRecord } {
    const key = `${ticket.config.gameKey}:${ticket.preset}`;
    const queue = this.queues.get(key) ?? [];
    const entry: RaceMatchmakingTicket = {
      ...ticket,
      ticketId: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      joinedAt: Date.now(),
    };
    queue.push(entry);
    this.queues.set(key, queue);

    if (queue.length >= ticket.config.playerCount) {
      const matched = queue.splice(0, ticket.config.playerCount);
      void this.materializeMatchedRoom(matched).then(onMatched);
      return { ticketId: entry.ticketId };
    }

    // 7-second auto-bot fallback (5–10 sec window)
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      const currentQueue = this.queues.get(key);
      if (!currentQueue) return;
      const stillWaiting = currentQueue.findIndex((t) => t.ticketId === entry.ticketId);
      if (stillWaiting === -1) return;

      const batch = currentQueue.splice(0, ticket.config.playerCount);
      if (batch.length > 0) {
        this.logger.log(`Auto-bot fallback triggered for ${key} (${batch.length} human(s))`);
        void this.materializeMatchedRoom(batch).then(onMatched);
      }
    }, 7000);
    this.timers.add(timer);

    return { ticketId: entry.ticketId };
  }

  private async materializeMatchedRoom(tickets: RaceMatchmakingTicket[]): Promise<RaceRoomRecord> {
    const lead = tickets[0];
    const room = this.createPrivateRoom(
      { playerId: lead.playerId, socketId: lead.socketId, name: lead.name },
      lead.config,
    );
    for (const extra of tickets.slice(1)) {
      await this.joinPrivateRoom(room.code, {
        playerId: extra.playerId,
        socketId: extra.socketId,
        name: extra.name,
      });
    }
    return this.startRoomMatch(room.code, null, true);
  }

  async rollDice(code: string, playerId: string): Promise<RaceRoomRecord> {
    const room = await this.loadRoom(code);
    if (!room || !room.state) throw new Error('Active match not found');
    const current = room.state.players[room.state.currentTurnIndex];
    if (current.id !== playerId) {
      throw new Error('Not your turn');
    }
    room.state = rollForCurrentTurn(room.state);
    if (room.state.phase === 'finished') room.status = 'finished';
    void this.persistence.setJson(`race_room:${room.code}`, room);
    return room;
  }

  async moveToken(code: string, playerId: string, tokenId: string): Promise<RaceRoomRecord> {
    const room = await this.loadRoom(code);
    if (!room || !room.state) throw new Error('Active match not found');
    const current = room.state.players[room.state.currentTurnIndex];
    if (current.id !== playerId) {
      throw new Error('Not your turn');
    }
    room.state = applyTurnMove(room.state, tokenId);
    if (room.state.phase === 'finished') room.status = 'finished';
    void this.persistence.setJson(`race_room:${room.code}`, room);
    return room;
  }

  async stepBotIfNeeded(code: string): Promise<RaceRoomRecord | null> {
    const room = await this.loadRoom(code);
    if (!room || !room.state || room.state.phase === 'finished') return null;

    const current = room.state.players[room.state.currentTurnIndex];
    if (!current.isBot) return null;

    if (room.state.phase === 'awaiting_roll') {
      room.state = rollForCurrentTurn(room.state);
    }
    if (
      room.state.phase === 'awaiting_move' &&
      room.state.players[room.state.currentTurnIndex].isBot
    ) {
      const choice = chooseBotMove(room.state, current.botDifficulty);
      if (choice) {
        room.state = applyTurnMove(room.state, choice.tokenId);
      }
    }
    if (room.state.phase === 'finished') room.status = 'finished';
    void this.persistence.setJson(`race_room:${room.code}`, room);
    return room;
  }

  private generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return this.rooms.has(code) ? this.generateRoomCode() : code;
  }
}
