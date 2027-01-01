import type { BoardPoint, BotDifficulty, EngineMoveResult } from './types.js';

export type BaghBakriVariant = 'standard' | 'mini';
export type BaghBakriSide = 'tiger' | 'goat';
export type BaghBakriCell = BaghBakriSide | null;

export interface BaghBakriConfig {
  variant: BaghBakriVariant;
}

export interface BaghBakriState {
  config: BaghBakriConfig;
  board: BaghBakriCell[];
  turn: BaghBakriSide;
  goatsToPlace: number;
  capturedGoats: number;
  captureTarget: number;
  moveCount: number;
  movesSinceCapture: number;
  winner: BaghBakriSide | 'draw' | null;
  winReason: string | null;
  lastMove?: BaghBakriMove;
}

export type BaghBakriMove =
  | { type: 'place'; to: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'capture'; from: number; over: number; to: number };

interface BaghBakriTopology {
  points: BoardPoint[];
  lines: number[][];
  edges: [number, number][];
  adjacency: Record<number, number[]>;
  jumps: [number, number, number][];
  initialTigers: number[];
  totalGoats: number;
  captureTarget: number;
}

function compileTopology(
  points: BoardPoint[],
  lines: number[][],
  initialTigers: number[],
  totalGoats: number,
  captureTarget: number,
): BaghBakriTopology {
  const edgeSet = new Set<string>();
  const edges: [number, number][] = [];
  const adjSet: Record<number, Set<number>> = {};
  const jumps: [number, number, number][] = [];

  for (let i = 0; i < points.length; i++) adjSet[i] = new Set();

  for (const line of lines) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i];
      const b = line[i + 1];
      adjSet[a].add(b);
      adjSet[b].add(a);
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([a, b]);
      }
    }
    for (let i = 0; i < line.length - 2; i++) {
      const a = line[i];
      const b = line[i + 1];
      const c = line[i + 2];
      jumps.push([a, b, c], [c, b, a]);
    }
  }

  const adjacency: Record<number, number[]> = {};
  for (let i = 0; i < points.length; i++) adjacency[i] = Array.from(adjSet[i]);

  return { points, lines, edges, adjacency, jumps, initialTigers, totalGoats, captureTarget };
}

// Standard 23-node Aadu Puli Attam (3 Tigers vs 15 Goats)
// Apex 0; Rows 1..3 have 6 points each; Row 4 has 4 points.
const STANDARD_POINTS: BoardPoint[] = (() => {
  const pts: BoardPoint[] = [{ id: 0, x: 160, y: 24 }];
  // Rays from apex (160, 24) to bottom points (52, 234), (124, 234), (196, 234), (268, 234)
  const bottomXs = [52, 124, 196, 268];
  const rowYs = [84, 134, 184];
  const outerLeftX = 24;
  const outerRightX = 296;

  let id = 1;
  for (let r = 0; r < 3; r++) {
    const y = rowYs[r];
    const t = (y - 24) / (234 - 24);
    pts.push({ id: id++, x: outerLeftX, y });
    for (const bx of bottomXs) {
      pts.push({ id: id++, x: Math.round((160 + t * (bx - 160)) * 10) / 10, y });
    }
    pts.push({ id: id++, x: outerRightX, y });
  }
  for (const bx of bottomXs) {
    pts.push({ id: id++, x: bx, y: 234 });
  }
  return pts;
})();

const STANDARD_LINES: number[][] = [
  // 4 horizontal rows
  [1, 2, 3, 4, 5, 6],
  [7, 8, 9, 10, 11, 12],
  [13, 14, 15, 16, 17, 18],
  [19, 20, 21, 22],
  // 4 diverging rays from apex
  [0, 2, 8, 14, 19],
  [0, 3, 9, 15, 20],
  [0, 4, 10, 16, 21],
  [0, 5, 11, 17, 22],
  // 2 outer vertical side edges
  [1, 7, 13],
  [6, 12, 18],
];

// Mini 13-node board (2 Tigers vs 8 Goats)
const MINI_POINTS: BoardPoint[] = (() => {
  const pts: BoardPoint[] = [{ id: 0, x: 160, y: 26 }];
  const bottomXs = [48, 122, 198, 272];
  const rowYs = [94, 162, 232];
  let id = 1;
  for (const y of rowYs) {
    const t = (y - 26) / (232 - 26);
    for (const bx of bottomXs) {
      pts.push({ id: id++, x: Math.round((160 + t * (bx - 160)) * 10) / 10, y });
    }
  }
  return pts;
})();

const MINI_LINES: number[][] = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [0, 1, 5, 9],
  [0, 2, 6, 10],
  [0, 3, 7, 11],
  [0, 4, 8, 12],
];

export const BAGH_BAKRI_TOPOLOGIES: Record<BaghBakriVariant, BaghBakriTopology> = {
  standard: compileTopology(STANDARD_POINTS, STANDARD_LINES, [0, 3, 4], 15, 5),
  mini: compileTopology(MINI_POINTS, MINI_LINES, [0, 2], 8, 4),
};

export function createBaghBakriState(
  config: BaghBakriConfig = { variant: 'standard' },
): BaghBakriState {
  const topo = BAGH_BAKRI_TOPOLOGIES[config.variant];
  const board = Array<BaghBakriCell>(topo.points.length).fill(null);
  for (const idx of topo.initialTigers) board[idx] = 'tiger';
  return {
    config,
    board,
    turn: 'goat',
    goatsToPlace: topo.totalGoats,
    capturedGoats: 0,
    captureTarget: topo.captureTarget,
    moveCount: 0,
    movesSinceCapture: 0,
    winner: null,
    winReason: null,
  };
}

export function getBaghBakriValidMoves(state: BaghBakriState): BaghBakriMove[] {
  if (state.winner) return [];
  const topo = BAGH_BAKRI_TOPOLOGIES[state.config.variant];
  const moves: BaghBakriMove[] = [];

  if (state.turn === 'goat') {
    if (state.goatsToPlace > 0) {
      for (let i = 0; i < state.board.length; i++) {
        if (state.board[i] === null) moves.push({ type: 'place', to: i });
      }
      return moves;
    }
    for (let from = 0; from < state.board.length; from++) {
      if (state.board[from] === 'goat') {
        for (const to of topo.adjacency[from]) {
          if (state.board[to] === null) moves.push({ type: 'move', from, to });
        }
      }
    }
    return moves;
  }

  // Tiger turn: slide or capture jump
  for (const [from, over, to] of topo.jumps) {
    if (state.board[from] === 'tiger' && state.board[over] === 'goat' && state.board[to] === null) {
      moves.push({ type: 'capture', from, over, to });
    }
  }
  for (let from = 0; from < state.board.length; from++) {
    if (state.board[from] === 'tiger') {
      for (const to of topo.adjacency[from]) {
        if (state.board[to] === null) moves.push({ type: 'move', from, to });
      }
    }
  }
  return moves;
}

export function applyBaghBakriMove(
  state: BaghBakriState,
  move: BaghBakriMove,
): EngineMoveResult<BaghBakriState> {
  if (state.winner) return { valid: false, state, error: 'Game already finished' };

  const legal = getBaghBakriValidMoves(state).some((m) => {
    if (m.type !== move.type) return false;
    if (m.type === 'place' && move.type === 'place') return m.to === move.to;
    if (m.type === 'move' && move.type === 'move') return m.from === move.from && m.to === move.to;
    if (m.type === 'capture' && move.type === 'capture') {
      return m.from === move.from && m.over === move.over && m.to === move.to;
    }
    return false;
  });
  if (!legal) return { valid: false, state, error: 'Illegal move for Bagh-Bakri' };

  const board = [...state.board];
  let goatsToPlace = state.goatsToPlace;
  let capturedGoats = state.capturedGoats;
  let captured = false;

  if (move.type === 'place') {
    board[move.to] = 'goat';
    goatsToPlace -= 1;
  } else if (move.type === 'move') {
    board[move.from] = null;
    board[move.to] = state.turn;
  } else if (move.type === 'capture') {
    board[move.from] = null;
    board[move.over] = null;
    board[move.to] = 'tiger';
    capturedGoats += 1;
    captured = true;
  }

  const nextTurn: BaghBakriSide = state.turn === 'goat' ? 'tiger' : 'goat';
  const movesSinceCapture =
    move.type === 'capture' || move.type === 'place' ? 0 : state.movesSinceCapture + 1;
  const nextState: BaghBakriState = {
    config: state.config,
    board,
    turn: nextTurn,
    goatsToPlace,
    capturedGoats,
    captureTarget: state.captureTarget,
    moveCount: state.moveCount + 1,
    movesSinceCapture,
    winner: null,
    winReason: null,
    lastMove: move,
  };

  if (capturedGoats >= state.captureTarget) {
    nextState.winner = 'tiger';
    nextState.winReason = `Tigers captured ${state.captureTarget} Goats`;
    return { valid: true, state: nextState, captured };
  }

  const nextMoves = getBaghBakriValidMoves(nextState);
  if (nextMoves.length === 0) {
    nextState.winner = state.turn;
    nextState.winReason =
      nextTurn === 'tiger' ? 'Goats completely trapped all Tigers' : 'Goats have no legal moves';
    return { valid: true, state: nextState, captured };
  }

  if (movesSinceCapture >= 50) {
    nextState.winner = 'draw';
    nextState.winReason = '50 moves without placement or capture';
  }

  return { valid: true, state: nextState, captured };
}

function evaluateBaghBakri(state: BaghBakriState): number {
  if (state.winner === 'tiger') return 4000 - state.moveCount;
  if (state.winner === 'goat') return -4000 + state.moveCount;
  if (state.winner === 'draw') return 0;

  const topo = BAGH_BAKRI_TOPOLOGIES[state.config.variant];
  let tigerMobility = 0;
  let captureThreats = 0;

  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i] === 'tiger') {
      for (const n of topo.adjacency[i]) {
        if (state.board[n] === null) tigerMobility += 1;
      }
    }
  }
  for (const [from, over, to] of topo.jumps) {
    if (state.board[from] === 'tiger' && state.board[over] === 'goat' && state.board[to] === null) {
      captureThreats += 1;
    }
  }

  return state.capturedGoats * 220 + tigerMobility * 24 + captureThreats * 65;
}

function alphabetaBaghBakri(
  state: BaghBakriState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingTiger: boolean,
): number {
  if (depth === 0 || state.winner !== null) return evaluateBaghBakri(state);
  const moves = getBaghBakriValidMoves(state);
  if (moves.length === 0) return evaluateBaghBakri(state);

  const ordered =
    moves.length > 20 && depth <= 2
      ? [...moves].sort((a, b) => (a.type === 'capture' ? -1 : b.type === 'capture' ? 1 : 0))
      : moves;
  const slice = ordered.length > 20 && depth <= 2 ? ordered.slice(0, 20) : ordered;

  if (maximizingTiger) {
    let val = -Infinity;
    for (const m of slice) {
      const res = applyBaghBakriMove(state, m);
      val = Math.max(val, alphabetaBaghBakri(res.state, depth - 1, alpha, beta, false));
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return val;
  } else {
    let val = Infinity;
    for (const m of slice) {
      const res = applyBaghBakriMove(state, m);
      val = Math.min(val, alphabetaBaghBakri(res.state, depth - 1, alpha, beta, true));
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return val;
  }
}

export function getBaghBakriBotMove(
  state: BaghBakriState,
  difficulty: BotDifficulty,
): BaghBakriMove | null {
  const moves = getBaghBakriValidMoves(state);
  if (moves.length === 0) return null;

  if (difficulty === 'easy' && Math.random() < 0.45) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const maximizing = state.turn === 'tiger';
  const depth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4;
  const ordered = [...moves].sort((a, b) => (a.type === 'capture' ? -1 : b.type === 'capture' ? 1 : 0));

  let bestMove = ordered[0];
  let bestScore = maximizing ? -Infinity : Infinity;

  for (const m of ordered) {
    const res = applyBaghBakriMove(state, m);
    const score = alphabetaBaghBakri(res.state, depth - 1, -Infinity, Infinity, !maximizing);
    const jitter = difficulty === 'hard' ? 0 : (Math.random() - 0.5) * 8;
    const adjusted = score + jitter;
    if (maximizing ? adjusted > bestScore : adjusted < bestScore) {
      bestScore = adjusted;
      bestMove = m;
    }
  }
  return bestMove;
}
