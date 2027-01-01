import type { BotDifficulty, EngineMoveResult } from './types.js';

export type PallanguzhiPlayer = 'p1' | 'p2';
export type PallanguzhiDirection = 'cw' | 'ccw';

export interface PallanguzhiConfig {
  pitsPerRow: 5 | 7;
  seedsPerPit: 4 | 5 | 6;
  direction: PallanguzhiDirection;
}

export interface PallanguzhiState {
  config: PallanguzhiConfig;
  /**
   * Circular array of length 2 * pitsPerRow:
   * - 0 .. pitsPerRow - 1: Player 1's bottom row (left to right)
   * - pitsPerRow .. 2*pitsPerRow - 1: Player 2's top row (right to left)
   */
  pits: number[];
  scores: Record<PallanguzhiPlayer, number>;
  turn: PallanguzhiPlayer;
  moveCount: number;
  winner: PallanguzhiPlayer | 'draw' | null;
  winReason: string | null;
  lastMove?: PallanguzhiMove;
}

export interface PallanguzhiMove {
  pitIndex: number;
}

export function createPallanguzhiState(
  config: PallanguzhiConfig = { pitsPerRow: 7, seedsPerPit: 5, direction: 'ccw' },
): PallanguzhiState {
  const totalPits = config.pitsPerRow * 2;
  return {
    config,
    pits: Array<number>(totalPits).fill(config.seedsPerPit),
    scores: { p1: 0, p2: 0 },
    turn: 'p1',
    moveCount: 0,
    winner: null,
    winReason: null,
  };
}

export function isOwnPit(player: PallanguzhiPlayer, pitIndex: number, pitsPerRow: number): boolean {
  if (player === 'p1') return pitIndex >= 0 && pitIndex < pitsPerRow;
  return pitIndex >= pitsPerRow && pitIndex < pitsPerRow * 2;
}

export function getPallanguzhiValidMoves(state: PallanguzhiState): PallanguzhiMove[] {
  if (state.winner) return [];
  const n = state.config.pitsPerRow;
  const start = state.turn === 'p1' ? 0 : n;
  const end = start + n;
  const moves: PallanguzhiMove[] = [];
  for (let i = start; i < end; i++) {
    if (state.pits[i] > 0) moves.push({ pitIndex: i });
  }
  return moves;
}

function stepPit(index: number, total: number, dir: PallanguzhiDirection): number {
  return dir === 'ccw' ? (index + 1) % total : (index - 1 + total) % total;
}

function sumRow(pits: number[], player: PallanguzhiPlayer, n: number): number {
  const start = player === 'p1' ? 0 : n;
  let sum = 0;
  for (let i = start; i < start + n; i++) sum += pits[i];
  return sum;
}

export function applyPallanguzhiMove(
  state: PallanguzhiState,
  move: PallanguzhiMove,
): EngineMoveResult<PallanguzhiState> {
  if (state.winner) return { valid: false, state, error: 'Game already finished' };
  const n = state.config.pitsPerRow;
  if (!isOwnPit(state.turn, move.pitIndex, n) || state.pits[move.pitIndex] <= 0) {
    return { valid: false, state, error: 'Must pick a non-empty pit on your side' };
  }

  const pits = [...state.pits];
  const scores = { ...state.scores };
  const total = n * 2;
  const dir = state.config.direction;

  let curr = move.pitIndex;
  let hand = pits[curr];
  pits[curr] = 0;
  let captured = false;

  // Relay sowing with safety iteration guard
  for (let guard = 0; guard < 400; guard++) {
    while (hand > 0) {
      curr = stepPit(curr, total, dir);
      pits[curr] += 1;
      hand -= 1;
    }
    if (pits[curr] > 1) {
      // Relay: pick up all seeds from landed pit and continue
      hand = pits[curr];
      pits[curr] = 0;
    } else {
      // Landed in empty pit (now has 1): capture next pit in sowing direction
      const nextPit = stepPit(curr, total, dir);
      if (pits[nextPit] > 0) {
        scores[state.turn] += pits[nextPit];
        pits[nextPit] = 0;
        captured = true;
      }
      break;
    }
  }
  // Conserve seeds if safety guard ever tripped mid-relay
  if (hand > 0) {
    pits[curr] += hand;
    hand = 0;
  }

  const nextTurn: PallanguzhiPlayer = state.turn === 'p1' ? 'p2' : 'p1';
  const p1Remaining = sumRow(pits, 'p1', n);
  const p2Remaining = sumRow(pits, 'p2', n);

  let winner: PallanguzhiPlayer | 'draw' | null = null;
  let winReason: string | null = null;

  if (p1Remaining === 0 || p2Remaining === 0) {
    // Sweep remaining seeds to whoever still has seeds on their row
    scores.p1 += p1Remaining;
    scores.p2 += p2Remaining;
    for (let i = 0; i < total; i++) pits[i] = 0;

    if (scores.p1 > scores.p2) {
      winner = 'p1';
      winReason = `Player 1 collected ${scores.p1} vs ${scores.p2} seeds`;
    } else if (scores.p2 > scores.p1) {
      winner = 'p2';
      winReason = `Player 2 collected ${scores.p2} vs ${scores.p1} seeds`;
    } else {
      winner = 'draw';
      winReason = `Equal seed count (${scores.p1} each)`;
    }
  }

  return {
    valid: true,
    captured,
    state: {
      config: state.config,
      pits,
      scores,
      turn: nextTurn,
      moveCount: state.moveCount + 1,
      winner,
      winReason,
      lastMove: move,
    },
  };
}

function evaluatePallanguzhi(state: PallanguzhiState, perspective: PallanguzhiPlayer): number {
  const opp: PallanguzhiPlayer = perspective === 'p1' ? 'p2' : 'p1';
  if (state.winner === perspective) return 5000 + (state.scores[perspective] - state.scores[opp]);
  if (state.winner === opp) return -5000 + (state.scores[perspective] - state.scores[opp]);
  if (state.winner === 'draw') return 0;

  const n = state.config.pitsPerRow;
  const myRow = sumRow(state.pits, perspective, n);
  const oppRow = sumRow(state.pits, opp, n);
  return (state.scores[perspective] - state.scores[opp]) * 18 + (myRow - oppRow) * 3;
}

function alphabetaPallanguzhi(
  state: PallanguzhiState,
  depth: number,
  alpha: number,
  beta: number,
  perspective: PallanguzhiPlayer,
): number {
  if (depth === 0 || state.winner !== null) return evaluatePallanguzhi(state, perspective);
  const moves = getPallanguzhiValidMoves(state);
  if (moves.length === 0) return evaluatePallanguzhi(state, perspective);

  const maximizing = state.turn === perspective;
  if (maximizing) {
    let val = -Infinity;
    for (const m of moves) {
      const res = applyPallanguzhiMove(state, m);
      val = Math.max(val, alphabetaPallanguzhi(res.state, depth - 1, alpha, beta, perspective));
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return val;
  } else {
    let val = Infinity;
    for (const m of moves) {
      const res = applyPallanguzhiMove(state, m);
      val = Math.min(val, alphabetaPallanguzhi(res.state, depth - 1, alpha, beta, perspective));
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return val;
  }
}

export function getPallanguzhiBotMove(
  state: PallanguzhiState,
  difficulty: BotDifficulty,
): PallanguzhiMove | null {
  const moves = getPallanguzhiValidMoves(state);
  if (moves.length === 0) return null;

  if (difficulty === 'easy' && Math.random() < 0.5) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const perspective = state.turn;
  const depth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 4;

  let bestMove = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const res = applyPallanguzhiMove(state, m);
    const score =
      alphabetaPallanguzhi(res.state, depth - 1, -Infinity, Infinity, perspective) +
      (difficulty === 'hard' ? 0 : (Math.random() - 0.5) * 4);
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }
  return bestMove;
}
