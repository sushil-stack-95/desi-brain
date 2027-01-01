import {
  type AshtaConfig,
  type GameLogEntry,
  type LegalMove,
  type PlayerSetup,
  type PlayerState,
  SEAT_COLORS,
  type UnifiedGameState,
} from './types.js';

export interface GridCoord {
  row: number;
  col: number;
}

export interface AshtaGeometry {
  boardSize: 5 | 7;
  outerRingLength: number;
  homeProgress: number;
  safeKeys: Set<string>;
  pathsBySeat: GridCoord[][];
}

function rotateCoordCCW(coord: GridCoord, boardSize: number, steps: number): GridCoord {
  let { row, col } = coord;
  const max = boardSize - 1;
  for (let i = 0; i < steps; i++) {
    // 90 deg counter-clockwise around board center: (r, c) -> (max - c, r)
    const nextRow = max - col;
    const nextCol = row;
    row = nextRow;
    col = nextCol;
  }
  return { row, col };
}

function buildSeat0Path5x5(): GridCoord[] {
  // 16 outer CCW starting at (4,2)
  const outer: GridCoord[] = [
    { row: 4, col: 2 },
    { row: 4, col: 3 },
    { row: 4, col: 4 },
    { row: 3, col: 4 },
    { row: 2, col: 4 },
    { row: 1, col: 4 },
    { row: 0, col: 4 },
    { row: 0, col: 3 },
    { row: 0, col: 2 },
    { row: 0, col: 1 },
    { row: 0, col: 0 },
    { row: 1, col: 0 },
    { row: 2, col: 0 },
    { row: 3, col: 0 },
    { row: 4, col: 0 },
    { row: 4, col: 1 },
  ];
  // 8 inner CW starting at (3,1) ending at (3,2)
  const inner: GridCoord[] = [
    { row: 3, col: 1 },
    { row: 2, col: 1 },
    { row: 1, col: 1 },
    { row: 1, col: 2 },
    { row: 1, col: 3 },
    { row: 2, col: 3 },
    { row: 3, col: 3 },
    { row: 3, col: 2 },
  ];
  const center: GridCoord = { row: 2, col: 2 };
  return [...outer, ...inner, center];
}

function buildSeat0Path7x7(): GridCoord[] {
  // 24 outer CCW starting at (6,3)
  const outer: GridCoord[] = [
    { row: 6, col: 3 },
    { row: 6, col: 4 },
    { row: 6, col: 5 },
    { row: 6, col: 6 },
    { row: 5, col: 6 },
    { row: 4, col: 6 },
    { row: 3, col: 6 },
    { row: 2, col: 6 },
    { row: 1, col: 6 },
    { row: 0, col: 6 },
    { row: 0, col: 5 },
    { row: 0, col: 4 },
    { row: 0, col: 3 },
    { row: 0, col: 2 },
    { row: 0, col: 1 },
    { row: 0, col: 0 },
    { row: 1, col: 0 },
    { row: 2, col: 0 },
    { row: 3, col: 0 },
    { row: 4, col: 0 },
    { row: 5, col: 0 },
    { row: 6, col: 0 },
    { row: 6, col: 1 },
    { row: 6, col: 2 },
  ];
  // 16 middle CW starting at (5,2) ending at (5,3)
  const middle: GridCoord[] = [
    { row: 5, col: 2 },
    { row: 5, col: 1 },
    { row: 4, col: 1 },
    { row: 3, col: 1 },
    { row: 2, col: 1 },
    { row: 1, col: 1 },
    { row: 1, col: 2 },
    { row: 1, col: 3 },
    { row: 1, col: 4 },
    { row: 1, col: 5 },
    { row: 2, col: 5 },
    { row: 3, col: 5 },
    { row: 4, col: 5 },
    { row: 5, col: 5 },
    { row: 5, col: 4 },
    { row: 5, col: 3 },
  ];
  // 8 inner CCW starting at (4,3) ending at (4,2)
  const inner: GridCoord[] = [
    { row: 4, col: 3 },
    { row: 4, col: 4 },
    { row: 3, col: 4 },
    { row: 2, col: 4 },
    { row: 2, col: 3 },
    { row: 2, col: 2 },
    { row: 3, col: 2 },
    { row: 4, col: 2 },
  ];
  const center: GridCoord = { row: 3, col: 3 };
  return [...outer, ...middle, ...inner, center];
}

export function coordKey(c: GridCoord): string {
  return `${c.row},${c.col}`;
}

export function getAshtaGeometry(boardSize: 5 | 7): AshtaGeometry {
  const basePath = boardSize === 5 ? buildSeat0Path5x5() : buildSeat0Path7x7();
  const pathsBySeat = [0, 1, 2, 3].map((seat) =>
    basePath.map((c) => rotateCoordCCW(c, boardSize, seat)),
  );

  const safeCoords: GridCoord[] =
    boardSize === 5
      ? [
          { row: 4, col: 2 },
          { row: 2, col: 4 },
          { row: 0, col: 2 },
          { row: 2, col: 0 },
          { row: 2, col: 2 },
        ]
      : [
          { row: 6, col: 3 },
          { row: 3, col: 6 },
          { row: 0, col: 3 },
          { row: 3, col: 0 },
          { row: 4, col: 3 },
          { row: 3, col: 4 },
          { row: 2, col: 3 },
          { row: 3, col: 2 },
          { row: 3, col: 3 },
        ];

  return {
    boardSize,
    outerRingLength: boardSize === 5 ? 16 : 24,
    homeProgress: basePath.length - 1,
    safeKeys: new Set(safeCoords.map(coordKey)),
    pathsBySeat,
  };
}

const SEAT_SLOTS_BY_COUNT: Record<number, number[]> = {
  2: [0, 2],
  3: [0, 1, 2],
  4: [0, 1, 2, 3],
};

export function createAshtaState(
  matchId: string,
  setups: PlayerSetup[],
  config: Omit<AshtaConfig, 'gameKey' | 'playerCount'>,
): UnifiedGameState {
  const count = Math.max(2, Math.min(4, setups.length));
  const seatSlots = SEAT_SLOTS_BY_COUNT[count];

  const normalizedConfig: AshtaConfig = {
    gameKey: 'ashta',
    playerCount: count,
    gotiCount: config.gotiCount,
    boardSize: config.boardSize,
    captureCompulsory: config.captureCompulsory,
    turnTimerSec: config.turnTimerSec,
  };

  const players: PlayerState[] = setups.slice(0, count).map((setup, idx) => ({
    id: setup.id,
    seatIndex: seatSlots[idx],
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
      progress: 0, // Gotis start on their own safe cross house
      finished: false,
    })),
  }));

  return {
    matchId,
    gameKey: 'ashta',
    config: normalizedConfig,
    phase: 'awaiting_roll',
    players,
    currentTurnIndex: 0,
    consecutiveBonusRolls: 0,
    lastRoll: null,
    legalMoves: [],
    winnerIds: [],
    turnCount: 0,
    logs: [makeLog(players[0].id, `${players[0].name}'s turn to toss Kaudi`)],
  };
}

export function computeAshtaLegalMoves(state: UnifiedGameState, kaudiValue: number): LegalMove[] {
  const cfg = state.config as AshtaConfig;
  const geom = getAshtaGeometry(cfg.boardSize);
  const activePlayer = state.players[state.currentTurnIndex];
  const path = geom.pathsBySeat[activePlayer.seatIndex];
  const moves: LegalMove[] = [];

  for (const token of activePlayer.tokens) {
    if (token.finished) continue;

    const target = token.progress + kaudiValue;
    if (target > geom.homeProgress) continue;

    if (cfg.captureCompulsory && !activePlayer.hasCaptured && target >= geom.outerRingLength) {
      continue;
    }

    const destCoord = path[target];
    const destKey = coordKey(destCoord);
    const captured = findAshtaCaptures(state, activePlayer.id, destKey, geom);

    moves.push({
      tokenId: token.id,
      fromProgress: token.progress,
      toProgress: target,
      willCapture: captured.length > 0,
      capturedTokenIds: captured,
      willFinish: target === geom.homeProgress,
      specialEvent:
        token.progress < geom.outerRingLength && target >= geom.outerRingLength
          ? 'home_stretch'
          : undefined,
    });
  }

  return moves;
}

function findAshtaCaptures(
  state: UnifiedGameState,
  attackerId: string,
  destKey: string,
  geom: AshtaGeometry,
): string[] {
  if (geom.safeKeys.has(destKey)) return [];
  const hits: string[] = [];

  for (const other of state.players) {
    if (other.id === attackerId) continue;
    const otherPath = geom.pathsBySeat[other.seatIndex];
    for (const tok of other.tokens) {
      if (tok.finished) continue;
      if (coordKey(otherPath[tok.progress]) === destKey) {
        hits.push(tok.id);
      }
    }
  }
  return hits;
}

export function applyAshtaMove(state: UnifiedGameState, move: LegalMove): UnifiedGameState {
  const cfg = state.config as AshtaConfig;
  const players = structuredClone(state.players);
  const currentPlayer = players[state.currentTurnIndex];
  const token = currentPlayer.tokens.find((t) => t.id === move.tokenId);
  if (!token) return state;

  token.progress = move.toProgress;
  token.finished = move.willFinish;

  const logs = [...state.logs];
  if (move.willFinish) {
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} reached the center Moksha!`));
  }

  if (move.capturedTokenIds.length > 0) {
    currentPlayer.hasCaptured = true;
    for (const p of players) {
      for (const t of p.tokens) {
        if (move.capturedTokenIds.includes(t.id)) {
          t.progress = 0;
          t.finished = false;
        }
      }
    }
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} captured a Kaudi token! Inner ring unlocked!`));
  }

  const allFinished = currentPlayer.tokens.every((t) => t.finished);
  const winnerIds = [...state.winnerIds];
  if (allFinished && currentPlayer.finishedRank === null) {
    currentPlayer.finishedRank = winnerIds.length + 1;
    winnerIds.push(currentPlayer.id);
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} won #${currentPlayer.finishedRank}!`));
  }

  const remainingActive = players.filter((p) => p.finishedRank === null);
  const isGameOver = winnerIds.length > 0 && remainingActive.length <= 1;
  if (isGameOver && remainingActive.length === 1) {
    remainingActive[0].finishedRank = winnerIds.length + 1;
  }

  const rollBonus = state.lastRoll?.grantsExtraTurn ?? false;
  const grantExtra = !isGameOver && (rollBonus || move.willCapture || move.willFinish);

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
