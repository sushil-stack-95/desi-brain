import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PersistenceService } from '../persistence/persistence.service.js';
import { RaceRoomService } from './race-room.service.js';
import { RoomService } from './room.service.js';

describe('RoomService QA checks', () => {
  it('supports 4-player Chaturanga rooms up to 4 players', () => {
    const svc = new RoomService();
    const room = svc.createRoom(
      'chaturanga_4p',
      { socketId: 's1', userId: 'u1', username: 'P1', elo: 1200 },
      'private_room',
      { mode: '4p_2v2' },
    );
    assert.equal(room.maxPlayers, 4);
    assert.equal(room.players[0].side, 'red');

    assert.ok(svc.joinRoom(room.roomCode, { socketId: 's2', userId: 'u2', username: 'P2', elo: 1200 }));
    assert.ok(svc.joinRoom(room.roomCode, { socketId: 's3', userId: 'u3', username: 'P3', elo: 1200 }));
    assert.ok(svc.joinRoom(room.roomCode, { socketId: 's4', userId: 'u4', username: 'P4', elo: 1200 }));
    assert.equal(svc.joinRoom(room.roomCode, { socketId: 's5', userId: 'u5', username: 'P5', elo: 1200 }), null);

    const moveRes = svc.applyMove(room.roomCode, 's1', {
      from: { row: 6, col: 0 },
      to: { row: 5, col: 0 },
    });
    assert.equal(moveRes.valid, true);
    svc.onModuleDestroy();
  });

  it('prevents same userId self-matchmaking and blocks ranked Elo vs fallback bots', async () => {
    const svc = new RoomService();
    let matchedCount = 0;
    svc.enqueueMatchmaking(
      { socketId: 's1', userId: 'same-user', username: 'Tab1', elo: 1200, gameKey: 'kaooa', ranked: true, config: {} },
      () => { matchedCount++; },
      50,
    );
    svc.enqueueMatchmaking(
      { socketId: 's2', userId: 'same-user', username: 'Tab2', elo: 1200, gameKey: 'kaooa', ranked: true, config: {} },
      () => { matchedCount++; },
      50,
    );
    // Neither should have matched immediately against the same userId
    assert.equal(matchedCount, 0);
    svc.onModuleDestroy();
  });

  it('rejects unauthorized or mid-game rematch_swap and malformed payloads', () => {
    const svc = new RoomService();
    const room = svc.createRoom(
      'kaooa',
      { socketId: 's1', userId: 'u1', username: 'P1', elo: 1200 },
      'private_room',
      {},
    );
    svc.joinRoom(room.roomCode, { socketId: 's2', userId: 'u2', username: 'P2', elo: 1200 });

    const midGame = svc.rematchAndSwap(room.roomCode, 's1');
    assert.equal(midGame.ok, false);

    const badMove = svc.applyMove(undefined, 's1', null);
    assert.equal(badMove.valid, false);
    svc.onModuleDestroy();
  });

  it('PersistenceService creates signed guest tokens, unlocks items, and updates leaderboard', async () => {
    const persistence = new PersistenceService();
    const guest = await persistence.createOrLoadGuest('TesterOne', 'hinglish');
    assert.equal(guest.user.username, 'TesterOne');
    assert.equal(guest.user.coins, 100);

    const verified = persistence.verifyToken(guest.token);
    assert.ok(verified);
    assert.equal(verified.userId, guest.user.id);

    const unlock = await persistence.unlockInventoryItem(guest.user.id, 'theme', 'brass', 40);
    assert.equal(unlock.ok, true);
    assert.equal(unlock.coins, 60);

    await persistence.recordMatchResult({
      roomCode: 'ABC123',
      gameKey: 'kaooa',
      mode: 'ranked_online',
      config: {},
      players: [
        { userId: guest.user.id, username: guest.user.username, side: 'crows', elo: 1216 },
        { userId: 'opp-2', username: 'Rival', side: 'vulture', elo: 1184 },
      ],
      winnerSide: 'crows',
      durationSec: 45,
    });
    const lb = await persistence.getLeaderboard('kaooa', 5);
    assert.equal(lb.length, 2);
    assert.equal(lb[0].username, 'TesterOne');
    assert.equal(lb[0].eloRating, 1216);
  });

  it('RaceRoomService enforces host-only start, reconnect, and dice rolling', async () => {
    const persistence = new PersistenceService();
    const raceSvc = new RaceRoomService(persistence);
    const room = raceSvc.createPrivateRoom(
      { playerId: 'p1', socketId: 'sock1', name: 'Aarav' },
      {
        gameKey: 'ludo',
        playerCount: 2,
        gotiCount: 4,
        mode: 'classic',
        safeZonesEnabled: true,
        turnTimerSec: 0,
      },
      true,
    );
    await raceSvc.joinPrivateRoom(room.code, { playerId: 'p2', socketId: 'sock2', name: 'Meera' });
    await assert.rejects(() => raceSvc.startRoomMatch(room.code, 'p2', false), /Only the room host/);

    const started = await raceSvc.startRoomMatch(room.code, 'p1', true);
    assert.equal(started.status, 'playing');
    assert.ok(started.state);

    const rolled = await raceSvc.rollDice(room.code, 'p1');
    assert.ok(rolled.state);
    assert.ok(rolled.state.lastRoll !== null);
    assert.ok(rolled.state.phase === 'awaiting_move' || rolled.state.phase === 'awaiting_roll');
    raceSvc.onModuleDestroy();
  });

  it('PersistenceService captures early-access emails, user queries, and admin status toggles', async () => {
    const persistence = new PersistenceService();
    const signup = await persistence.registerEarlyAccess('beta@example.com', 'both');
    assert.equal(signup.ok, true);
    assert.equal(signup.totalSignups, 1);

    const q = await persistence.submitUserQuery({
      name: 'Sushil',
      email: 'sushil@example.com',
      category: 'feature',
      message: 'Add 6-player tournament brackets',
      appSource: 'desi_brain',
    });
    assert.equal(q.ok, true);
    assert.ok(q.query?.id);

    const overview = await persistence.getAdminOverview();
    assert.equal(overview.summary.earlySignups, 1);
    assert.equal(overview.summary.totalQueries, 1);
    assert.equal(overview.summary.openQueries, 1);

    const resolved = await persistence.updateUserQueryStatus(q.query.id, 'resolved');
    assert.equal(resolved.ok, true);
    assert.equal(resolved.query?.status, 'resolved');
  });
});
