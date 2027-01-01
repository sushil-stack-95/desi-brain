import {
  type GameLogEntry,
  type LegalMove,
  type MokshaConfig,
  type PlayerSetup,
  type PlayerState,
  SEAT_COLORS,
  type UnifiedGameState,
} from './types.js';

export interface MokshaBoardDefinition {
  targetSquare: number;
  cols: number;
  rows: number;
  ladders: Record<number, number>;
  snakes: Record<number, number>;
}

const CLASSIC_100_BOARD: MokshaBoardDefinition = {
  targetSquare: 100,
  cols: 10,
  rows: 10,
  ladders: {
    4: 25,
    13: 46,
    33: 49,
    42: 63,
    50: 69,
    62: 81,
    74: 92,
  },
  snakes: {
    27: 5,
    40: 3,
    43: 18,
    54: 31,
    66: 45,
    76: 58,
    89: 53,
    99: 41,
  },
};

const FAST_50_BOARD: MokshaBoardDefinition = {
  targetSquare: 50,
  cols: 10,
  rows: 5,
  ladders: {
    3: 17,
    11: 28,
    20: 38,
    31: 44,
  },
  snakes: {
    15: 6,
    24: 9,
    35: 18,
    47: 26,
  },
};

export function getMokshaBoard(mode: MokshaConfig['boardMode']): MokshaBoardDefinition {
  return mode === 'fast_50' ? FAST_50_BOARD : CLASSIC_100_BOARD;
}

export function createMokshaState(
  matchId: string,
  setups: PlayerSetup[],
  config: Omit<MokshaConfig, 'gameKey' | 'playerCount'>,
): UnifiedGameState {
  const count = Math.max(2, Math.min(6, setups.length));
  const normalizedConfig: MokshaConfig = {
    gameKey: 'moksha',
    playerCount: count,
    gotiCount: config.gotiCount,
    boardMode: config.boardMode,
    bonusLadder: config.bonusLadder,
    turnTimerSec: config.turnTimerSec,
  };

  const players: PlayerState[] = setups.slice(0, count).map((setup, idx) => ({
    id: setup.id,
    seatIndex: idx,
    name: setup.name,
    color: setup.color ?? SEAT_COLORS[idx % SEAT_COLORS.length],
    isBot: setup.isBot,
    botDifficulty: setup.botDifficulty ?? 'medium',
    hasCaptured: false,
    finishedRank: null,
    tokens: Array.from({ length: config.gotiCount }, (_, tIdx) => ({
      id: `${setup.id}_t${tIdx}`,
      playerId: setup.id,
      index: tIdx,
      progress: 0,
      finished: false,
    })),
  }));

  return {
    matchId,
    gameKey: 'moksha',
    config: normalizedConfig,
    phase: 'awaiting_roll',
    players,
    currentTurnIndex: 0,
    consecutiveBonusRolls: 0,
    lastRoll: null,
    legalMoves: [],
    winnerIds: [],
    turnCount: 0,
    logs: [makeLog(players[0].id, `${players[0].name}'s turn to roll`)],
  };
}

export function computeMokshaLegalMoves(state: UnifiedGameState, diceValue: number): LegalMove[] {
  const cfg = state.config as MokshaConfig;
  const board = getMokshaBoard(cfg.boardMode);
  const activePlayer = state.players[state.currentTurnIndex];
  const moves: LegalMove[] = [];

  for (const token of activePlayer.tokens) {
    if (token.finished) continue;

    const rawDest = token.progress + diceValue;
    if (rawDest > board.targetSquare) continue;

    let finalDest = rawDest;
    let specialEvent: LegalMove['specialEvent'];
    if (board.ladders[rawDest]) {
      finalDest = board.ladders[rawDest];
      specialEvent = 'ladder';
    } else if (board.snakes[rawDest]) {
      finalDest = board.snakes[rawDest];
      specialEvent = 'snake';
    }

    moves.push({
      tokenId: token.id,
      fromProgress: token.progress,
      toProgress: finalDest,
      willCapture: false,
      capturedTokenIds: [],
      willFinish: finalDest === board.targetSquare,
      specialEvent,
      specialDestination: specialEvent ? finalDest : undefined,
    });
  }

  return moves;
}

export function applyMokshaMove(state: UnifiedGameState, move: LegalMove): UnifiedGameState {
  const cfg = state.config as MokshaConfig;
  const players = structuredClone(state.players);
  const currentPlayer = players[state.currentTurnIndex];
  const token = currentPlayer.tokens.find((t) => t.id === move.tokenId);
  if (!token) return state;

  token.progress = move.toProgress;
  token.finished = move.willFinish;

  const logs = [...state.logs];
  if (move.specialEvent === 'ladder') {
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} climbed a ladder to ${move.toProgress}!`));
  } else if (move.specialEvent === 'snake') {
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} slid down a snake to ${move.toProgress}!`));
  }

  const allHome = currentPlayer.tokens.every((t) => t.finished);
  const winnerIds = [...state.winnerIds];
  if (allHome && currentPlayer.finishedRank === null) {
    currentPlayer.finishedRank = winnerIds.length + 1;
    winnerIds.push(currentPlayer.id);
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} attained Moksha (#${currentPlayer.finishedRank})!`));
  }

  const remainingActive = players.filter((p) => p.finishedRank === null);
  const isGameOver = winnerIds.length > 0 && remainingActive.length <= 1;
  if (isGameOver && remainingActive.length === 1) {
    remainingActive[0].finishedRank = winnerIds.length + 1;
  }

  const rolledSix = state.lastRoll?.value === 6;
  const ladderBonus = cfg.bonusLadder && move.specialEvent === 'ladder';
  const grantExtra = !isGameOver && (rolledSix || ladderBonus);

  let nextTurnIndex = state.currentTurnIndex;
  if (!grantExtra) {
    for (let offset = 1; offset <= players.length; offset++) {
      const idx = (state.currentTurnIndex + offset) % players.length;
      if (players[idx].finishedRank === null) {
        nextTurnIndex = idx;
        break;
      }
    }
  }

  return {
    ...state,
    players,
    winnerIds,
    phase: isGameOver ? 'finished' : 'awaiting_roll',
    currentTurnIndex: nextTurnIndex,
    consecutiveBonusRolls: grantExtra ? state.consecutiveBonusRolls + 1 : 0,
    legalMoves: [],
    turnCount: state.turnCount + 1,
    logs: logs.slice(-30),
  };
}

function makeLog(playerId: string, message: string): GameLogEntry {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    playerId,
    message,
    timestamp: Date.now(),
  };
}
