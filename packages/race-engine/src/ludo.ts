import {
  type GameLogEntry,
  type LegalMove,
  type LudoConfig,
  type PlayerSetup,
  type PlayerState,
  SEAT_COLORS,
  type UnifiedGameState,
} from './types.js';

export interface LudoGeometry {
  armCount: 4 | 6;
  seatArmMap: number[];
  outerLoopLength: number;
  lastOuterProgress: number;
  homeProgress: number;
  safeOuterIndices: Set<number>;
}

const SEAT_ARMS_BY_COUNT: Record<number, number[]> = {
  2: [0, 2],
  3: [0, 1, 2],
  4: [0, 1, 2, 3],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
};

export function getLudoGeometry(playerCount: number, safeZonesEnabled: boolean): LudoGeometry {
  const clamped = Math.max(2, Math.min(6, playerCount));
  const armCount: 4 | 6 = clamped <= 4 ? 4 : 6;
  const outerLoopLength = armCount * 13;
  const lastOuterProgress = outerLoopLength - 2;
  const homeProgress = outerLoopLength + 4;
  const seatArmMap = SEAT_ARMS_BY_COUNT[clamped];

  const safeOuterIndices = new Set<number>();
  if (safeZonesEnabled) {
    for (let arm = 0; arm < armCount; arm++) {
      safeOuterIndices.add(arm * 13);
      safeOuterIndices.add((arm * 13 + 8) % outerLoopLength);
    }
  }

  return {
    armCount,
    seatArmMap,
    outerLoopLength,
    lastOuterProgress,
    homeProgress,
    safeOuterIndices,
  };
}

export function getLudoOuterIndex(
  armIndex: number,
  progress: number,
  geometry: LudoGeometry,
): number | null {
  if (progress < 0 || progress > geometry.lastOuterProgress) {
    return null;
  }
  return (armIndex * 13 + progress) % geometry.outerLoopLength;
}

export function createLudoState(
  matchId: string,
  setups: PlayerSetup[],
  config: Omit<LudoConfig, 'gameKey' | 'playerCount'>,
): UnifiedGameState {
  const count = Math.max(2, Math.min(6, setups.length));
  const normalizedConfig: LudoConfig = {
    gameKey: 'ludo',
    playerCount: count,
    gotiCount: config.gotiCount,
    mode: config.mode,
    safeZonesEnabled: config.safeZonesEnabled,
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
      progress: -1,
      finished: false,
    })),
  }));

  return {
    matchId,
    gameKey: 'ludo',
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

export function computeLudoLegalMoves(state: UnifiedGameState, diceValue: number): LegalMove[] {
  const cfg = state.config as LudoConfig;
  const geometry = getLudoGeometry(cfg.playerCount, cfg.safeZonesEnabled);
  const activePlayer = state.players[state.currentTurnIndex];
  const activeArm = geometry.seatArmMap[activePlayer.seatIndex];
  const moves: LegalMove[] = [];

  for (const token of activePlayer.tokens) {
    if (token.finished) continue;

    if (token.progress === -1) {
      if (diceValue === 6) {
        const destOuter = getLudoOuterIndex(activeArm, 0, geometry)!;
        const captured = findLudoCaptures(state, activePlayer.id, destOuter, geometry);
        moves.push({
          tokenId: token.id,
          fromProgress: -1,
          toProgress: 0,
          willCapture: captured.length > 0,
          capturedTokenIds: captured,
          willFinish: false,
          specialEvent: 'enter_board',
        });
      }
      continue;
    }

    const target = token.progress + diceValue;
    if (target > geometry.homeProgress) continue;

    const destOuter = getLudoOuterIndex(activeArm, target, geometry);
    const captured =
      destOuter !== null ? findLudoCaptures(state, activePlayer.id, destOuter, geometry) : [];
    const willFinish = target === geometry.homeProgress;

    moves.push({
      tokenId: token.id,
      fromProgress: token.progress,
      toProgress: target,
      willCapture: captured.length > 0,
      capturedTokenIds: captured,
      willFinish,
      specialEvent:
        token.progress <= geometry.lastOuterProgress && target > geometry.lastOuterProgress
          ? 'home_stretch'
          : undefined,
    });
  }

  return moves;
}

function findLudoCaptures(
  state: UnifiedGameState,
  attackerId: string,
  outerIndex: number,
  geometry: LudoGeometry,
): string[] {
  if (geometry.safeOuterIndices.has(outerIndex)) {
    return [];
  }

  const hits: string[] = [];
  for (const other of state.players) {
    if (other.id === attackerId) continue;
    const otherArm = geometry.seatArmMap[other.seatIndex];
    for (const tok of other.tokens) {
      if (tok.finished || tok.progress < 0) continue;
      const otherOuter = getLudoOuterIndex(otherArm, tok.progress, geometry);
      if (otherOuter === outerIndex) {
        hits.push(tok.id);
      }
    }
  }
  return hits;
}

export function applyLudoMove(state: UnifiedGameState, move: LegalMove): UnifiedGameState {
  const cfg = state.config as LudoConfig;
  const players = structuredClone(state.players);
  const currentPlayer = players[state.currentTurnIndex];
  const token = currentPlayer.tokens.find((t) => t.id === move.tokenId);
  if (!token) return state;

  token.progress = move.toProgress;
  token.finished = move.willFinish;

  const logs = [...state.logs];
  if (move.specialEvent === 'enter_board') {
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} brought a goti out!`));
  } else if (move.willFinish) {
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} got a goti home!`));
  }

  if (move.capturedTokenIds.length > 0) {
    currentPlayer.hasCaptured = true;
    for (const p of players) {
      for (const t of p.tokens) {
        if (move.capturedTokenIds.includes(t.id)) {
          t.progress = -1;
          t.finished = false;
        }
      }
    }
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} captured an opponent goti!`));
  }

  // Check finish condition
  const finishedCount = currentPlayer.tokens.filter((t) => t.finished).length;
  const requiredHome = cfg.mode === 'express' ? 1 : cfg.gotiCount;
  const winnerIds = [...state.winnerIds];
  if (finishedCount >= requiredHome && currentPlayer.finishedRank === null) {
    currentPlayer.finishedRank = winnerIds.length + 1;
    winnerIds.push(currentPlayer.id);
    logs.push(makeLog(currentPlayer.id, `${currentPlayer.name} finished #${currentPlayer.finishedRank}!`));
  }

  const remainingActive = players.filter((p) => p.finishedRank === null);
  const isGameOver = winnerIds.length > 0 && (cfg.mode === 'express' || remainingActive.length <= 1);
  if (isGameOver && remainingActive.length === 1) {
    remainingActive[0].finishedRank = winnerIds.length + 1;
  }

  const rolledSix = state.lastRoll?.value === 6;
  const grantExtra = !isGameOver && (rolledSix || move.willCapture || move.willFinish);

  const nextTurnIndex = grantExtra ? state.currentTurnIndex : nextActivePlayerIndex(players, state.currentTurnIndex);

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

function nextActivePlayerIndex(players: PlayerState[], currentIdx: number): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (currentIdx + offset) % n;
    if (players[idx].finishedRank === null) return idx;
  }
  return currentIdx;
}

function makeLog(playerId: string, message: string): GameLogEntry {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    playerId,
    message,
    timestamp: Date.now(),
  };
}
