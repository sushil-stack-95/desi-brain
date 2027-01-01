import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyTurnMove,
  chooseBotMove,
  coordKey,
  createMatchState,
  getAshtaGeometry,
  getLudoGeometry,
  rollForCurrentTurn,
  rollKaudi4,
  type PlayerSetup,
} from '../../dist/index.js';

const twoPlayers: PlayerSetup[] = [
  { id: 'p1', name: 'Aarav', isBot: false },
  { id: 'p2', name: 'Meera', isBot: true, botDifficulty: 'hard' },
];

const sixPlayers: PlayerSetup[] = [
  { id: 'p1', name: 'P1', isBot: false },
  { id: 'p2', name: 'P2', isBot: false },
  { id: 'p3', name: 'P3', isBot: false },
  { id: 'p4', name: 'P4', isBot: false },
  { id: 'p5', name: 'P5', isBot: false },
  { id: 'p6', name: 'P6', isBot: false },
];

test('Ludo supports 2-4P 4-arm and 5-6P 6-arm hexagonal geometry', () => {
  const g4 = getLudoGeometry(4, true);
  assert.equal(g4.armCount, 4);
  assert.equal(g4.outerLoopLength, 52);
  assert.equal(g4.homeProgress, 56);

  const g6 = getLudoGeometry(6, true);
  assert.equal(g6.armCount, 6);
  assert.equal(g6.outerLoopLength, 78);
  assert.equal(g6.homeProgress, 82);

  const state6 = createMatchState('m_ludo_6p', sixPlayers, {
    gameKey: 'ludo',
    playerCount: 6,
    gotiCount: 2,
    mode: 'express',
    safeZonesEnabled: true,
    turnTimerSec: 20,
  });
  assert.equal(state6.players.length, 6);
  assert.equal(state6.players[0].tokens.length, 2);
});

test('Ludo requires 6 to exit yard and forfeits on 3 consecutive 6s', () => {
  let state = createMatchState('m_ludo_rules', twoPlayers, {
    gameKey: 'ludo',
    playerCount: 2,
    gotiCount: 1,
    mode: 'classic',
    safeZonesEnabled: true,
    turnTimerSec: 0,
  });

  // Roll 3 -> no legal moves, advances turn to P2
  state = rollForCurrentTurn(state, () => 0.4); // floor(0.4*6)+1 = 3
  assert.equal(state.lastRoll?.value, 3);
  assert.equal(state.currentTurnIndex, 1);

  // P2 rolls 6 -> can exit yard
  state = rollForCurrentTurn(state, () => 0.99); // 6
  assert.equal(state.lastRoll?.value, 6);
  assert.equal(state.phase, 'awaiting_move');
  assert.equal(state.legalMoves.length, 1);

  state = applyTurnMove(state, state.legalMoves[0].tokenId);
  assert.equal(state.players[1].tokens[0].progress, 0);
  assert.equal(state.currentTurnIndex, 1); // Bonus turn on 6

  // Second 6
  state = rollForCurrentTurn(state, () => 0.99);
  state = applyTurnMove(state, state.legalMoves[0].tokenId);
  assert.equal(state.players[1].tokens[0].progress, 6);
  assert.equal(state.consecutiveBonusRolls, 2);

  // Third 6 -> forfeited back to P1
  state = rollForCurrentTurn(state, () => 0.99);
  assert.equal(state.currentTurnIndex, 0);
  assert.equal(state.consecutiveBonusRolls, 0);
});

test('Kaudi 4-shell toss maps 0 up to 8 (Ashta) and 4 up to 4 (Chamma)', () => {
  const ashta = rollKaudi4(() => 0.9); // all false -> 0 up -> 8
  assert.equal(ashta.value, 8);
  assert.equal(ashta.grantsExtraTurn, true);

  const chamma = rollKaudi4(() => 0.1); // all true -> 4 up -> 4
  assert.equal(chamma.value, 4);
  assert.equal(chamma.grantsExtraTurn, true);
});

test('Ashta Chamma 5x5 and 7x7 paths have unique coordinates and enforce capture compulsory rule', () => {
  for (const size of [5, 7] as const) {
    const geom = getAshtaGeometry(size);
    const expectedLen = size === 5 ? 25 : 49;
    assert.equal(geom.pathsBySeat[0].length, expectedLen);
    for (let seat = 0; seat < 4; seat++) {
      const unique = new Set(geom.pathsBySeat[seat].map(coordKey));
      assert.equal(unique.size, expectedLen, `Seat ${seat} on ${size}x${size} has duplicate cells`);
    }
  }

  let state = createMatchState('m_ashta', twoPlayers, {
    gameKey: 'ashta',
    playerCount: 2,
    gotiCount: 2,
    boardSize: 5,
    captureCompulsory: true,
    turnTimerSec: 0,
  });

  // Put P1 token at progress 14 (one before inner ring at 16), without capture
  state.players[0].tokens[0].progress = 14;
  state.players[0].tokens[1].progress = 14;
  state.players[0].hasCaptured = false;

  // Roll 2 -> would reach progress 16 (inner ring), blocked by compulsory capture
  state = rollForCurrentTurn(state, () => 0.1); // 4 up = 4 -> progress 18 also blocked!
  assert.equal(state.legalMoves.length, 0);
  assert.equal(state.currentTurnIndex, 1);
});

test('Moksha Patam handles ladders, snakes, and bot move selection', () => {
  let state = createMatchState('m_moksha', twoPlayers, {
    gameKey: 'moksha',
    playerCount: 2,
    gotiCount: 1,
    boardMode: 'fast_50',
    bonusLadder: true,
    turnTimerSec: 0,
  });

  // Roll 3 -> square 3 has a ladder to 17 on fast_50
  state = rollForCurrentTurn(state, () => 0.4); // 3
  assert.equal(state.legalMoves.length, 1);
  assert.equal(state.legalMoves[0].specialEvent, 'ladder');
  assert.equal(state.legalMoves[0].toProgress, 17);

  state = applyTurnMove(state, state.legalMoves[0].tokenId);
  assert.equal(state.players[0].tokens[0].progress, 17);
  // Bonus ladder grants extra turn to P1
  assert.equal(state.currentTurnIndex, 0);

  // Advance turn manually to bot and test chooseBotMove
  state.currentTurnIndex = 1;
  state = rollForCurrentTurn(state, () => 0.5); // 4
  const botMove = chooseBotMove(state, 'hard');
  assert.ok(botMove !== null);
  state = applyTurnMove(state, botMove.tokenId);
  assert.equal(state.players[1].tokens[0].progress, 4);
});
