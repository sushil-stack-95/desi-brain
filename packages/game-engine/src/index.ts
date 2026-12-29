import { applyAshtaMove, computeAshtaLegalMoves, createAshtaState } from './ashta.js';
import { rollKaudi4, rollStandardDie, type RandomSource } from './dice.js';
import { applyLudoMove, computeLudoLegalMoves, createLudoState } from './ludo.js';
import { applyMokshaMove, computeMokshaLegalMoves, createMokshaState } from './moksha.js';
import type {
  ActiveGameConfig,
  LegalMove,
  PlayerSetup,
  UnifiedGameState,
} from './types.js';

export * from './types.js';
export * from './dice.js';
export * from './ludo.js';
export * from './ashta.js';
export * from './moksha.js';
export * from './bot.js';
export * from './localization.js';

export function createMatchState(
  matchId: string,
  players: PlayerSetup[],
  config: ActiveGameConfig,
): UnifiedGameState {
  switch (config.gameKey) {
    case 'ludo':
      return createLudoState(matchId, players, config);
    case 'ashta':
      return createAshtaState(matchId, players, config);
    case 'moksha':
      return createMokshaState(matchId, players, config);
  }
}

export function rollForCurrentTurn(
  state: UnifiedGameState,
  rng: RandomSource = Math.random,
): UnifiedGameState {
  if (state.phase !== 'awaiting_roll') return state;

  const roll =
    state.gameKey === 'ashta' ? rollKaudi4(rng) : rollStandardDie(rng);

  // Classic 3-consecutive-6s / bonus-roll forfeit guard for Ludo & Moksha
  if (
    (state.gameKey === 'ludo' || state.gameKey === 'moksha') &&
    roll.value === 6 &&
    state.consecutiveBonusRolls >= 2
  ) {
    const current = state.players[state.currentTurnIndex];
    const nextIdx = advanceTurnIndex(state);
    return {
      ...state,
      lastRoll: roll,
      legalMoves: [],
      phase: 'awaiting_roll',
      currentTurnIndex: nextIdx,
      consecutiveBonusRolls: 0,
      turnCount: state.turnCount + 1,
      logs: [
        ...state.logs,
        {
          id: `${Date.now()}_forfeit`,
          playerId: current.id,
          message: `${current.name} rolled three 6s in a row — turn forfeited!`,
          timestamp: Date.now(),
        },
      ].slice(-30),
    };
  }

  let legalMoves: LegalMove[] = [];
  if (state.gameKey === 'ludo') {
    legalMoves = computeLudoLegalMoves(state, roll.value);
  } else if (state.gameKey === 'ashta') {
    legalMoves = computeAshtaLegalMoves(state, roll.value);
  } else if (state.gameKey === 'moksha') {
    legalMoves = computeMokshaLegalMoves(state, roll.value);
  }

  if (legalMoves.length === 0) {
    const current = state.players[state.currentTurnIndex];
    const nextIdx = advanceTurnIndex(state);
    return {
      ...state,
      lastRoll: roll,
      legalMoves: [],
      phase: 'awaiting_roll',
      currentTurnIndex: nextIdx,
      consecutiveBonusRolls: 0,
      turnCount: state.turnCount + 1,
      logs: [
        ...state.logs,
        {
          id: `${Date.now()}_nomove`,
          playerId: current.id,
          message: `${current.name} rolled ${roll.label} (no legal moves)`,
          timestamp: Date.now(),
        },
      ].slice(-30),
    };
  }

  return {
    ...state,
    lastRoll: roll,
    legalMoves,
    phase: 'awaiting_move',
  };
}

export function applyTurnMove(
  state: UnifiedGameState,
  tokenId: string,
): UnifiedGameState {
  if (state.phase !== 'awaiting_move') return state;
  const move = state.legalMoves.find((m) => m.tokenId === tokenId);
  if (!move) return state;

  switch (state.gameKey) {
    case 'ludo':
      return applyLudoMove(state, move);
    case 'ashta':
      return applyAshtaMove(state, move);
    case 'moksha':
      return applyMokshaMove(state, move);
  }
}

function advanceTurnIndex(state: UnifiedGameState): number {
  const n = state.players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (state.currentTurnIndex + offset) % n;
    if (state.players[idx].finishedRank === null) return idx;
  }
  return state.currentTurnIndex;
}
