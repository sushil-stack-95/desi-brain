import type { BoardPoint, BotDifficulty, EngineMoveResult } from './types.js';

export type KaooaSide = 'crows' | 'vulture';
export type KaooaCell = KaooaSide | null;

export interface KaooaState {
  board: KaooaCell[];
  turn: KaooaSide;
  crowsToPlace: number;
  capturedCrows: number;
  vulturePlaced: boolean;
  moveCount: number;
  movesSinceCapture: number;
  winner: KaooaSide | 'draw' | null;
  winReason: string | null;
  lastMove?: KaooaMove;
}

export type KaooaMove =
  | { type: 'place'; to: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'capture'; from: number; over: number; to: number };

// 5 collinear 4-node lines forming a regular pentagram
export const KAOOA_LINES: readonly [number, number, number, number][] = [
  [0, 5, 6, 2],
  [1, 6, 7, 3],
  [2, 7, 8, 4],
  [3, 8, 9, 0],
  [4, 9, 5, 1],
];

// Precompute coordinates on a 300x300 viewBox
export const KAOOA_POINTS: BoardPoint[] = (() => {
  const cx = 150;
  const cy = 154;
  const outerR = 122;
  const innerR = outerR * (Math.sin(Math.PI / 10) / Math.sin((3 * Math.PI) / 10));
  const points: BoardPoint[] = [];

  for (let i = 0; i < 5; i++) {
    const angle = ((-90 + i * 72) * Math.PI) / 180;
    points.push({
      id: i,
      x: Math.round((cx + outerR * Math.cos(angle)) * 10) / 10,
      y: Math.round((cy + outerR * Math.sin(angle)) * 10) / 10,
    });
  }
  for (let i = 0; i < 5; i++) {
    const angle = ((-54 + i * 72) * Math.PI) / 180;
    points.push({
      id: 5 + i,
      x: Math.round((cx + innerR * Math.cos(angle)) * 10) / 10,
      y: Math.round((cy + innerR * Math.sin(angle)) * 10) / 10,
    });
  }
  return points;
})();

export const KAOOA_ADJACENCY: Record<number, number[]> = (() => {
  const adj: Record<number, Set<number>> = {};
  for (let i = 0; i < 10; i++) adj[i] = new Set();
  for (const line of KAOOA_LINES) {
    for (let i = 0; i < line.length - 1; i++) {
      adj[line[i]].add(line[i + 1]);
      adj[line[i + 1]].add(line[i]);
    }
  }
  const out: Record<number, number[]> = {};
  for (let i = 0; i < 10; i++) out[i] = Array.from(adj[i]);
  return out;
})();

// Valid jump triplets [from, over, to]
export const KAOOA_JUMPS: readonly [number, number, number][] = (() => {
  const jumps: [number, number, number][] = [];
  for (const [a, b, c, d] of KAOOA_LINES) {
    jumps.push([a, b, c], [b, c, d], [c, b, a], [d, c, b]);
  }
  return jumps;
})();

export function createKaooaState(): KaooaState {
  return {
    board: Array<KaooaCell>(10).fill(null),
    turn: 'crows',
    crowsToPlace: 7,
    capturedCrows: 0,
    vulturePlaced: false,
    moveCount: 0,
    movesSinceCapture: 0,
    winner: null,
    winReason: null,
  };
}

export function getKaooaValidMoves(state: KaooaState): KaooaMove[] {
  if (state.winner) return [];

  const moves: KaooaMove[] = [];
  if (state.turn === 'crows') {
    if (state.crowsToPlace > 0) {
      for (let i = 0; i < 10; i++) {
        if (state.board[i] === null) moves.push({ type: 'place', to: i });
      }
      return moves;
    }
    for (let from = 0; from < 10; from++) {
      if (state.board[from] === 'crows') {
        for (const to of KAOOA_ADJACENCY[from]) {
          if (state.board[to] === null) moves.push({ type: 'move', from, to });
        }
      }
    }
    return moves;
  }

  // Vulture turn
  if (!state.vulturePlaced) {
    for (let i = 0; i < 10; i++) {
      if (state.board[i] === null) moves.push({ type: 'place', to: i });
    }
    return moves;
  }

  const vIdx = state.board.indexOf('vulture');
  if (vIdx === -1) return [];

  for (const [from, over, to] of KAOOA_JUMPS) {
    if (from === vIdx && state.board[over] === 'crows' && state.board[to] === null) {
      moves.push({ type: 'capture', from, over, to });
    }
  }
  for (const to of KAOOA_ADJACENCY[vIdx]) {
    if (state.board[to] === null) moves.push({ type: 'move', from: vIdx, to });
  }
  return moves;
}

export function applyKaooaMove(state: KaooaState, move: KaooaMove): EngineMoveResult<KaooaState> {
  if (state.winner) {
    return { valid: false, state, error: 'Game is already finished' };
  }

  const legal = getKaooaValidMoves(state).some((m) => {
    if (m.type !== move.type) return false;
    if (m.type === 'place' && move.type === 'place') return m.to === move.to;
    if (m.type === 'move' && move.type === 'move') return m.from === move.from && m.to === move.to;
    if (m.type === 'capture' && move.type === 'capture') {
      return m.from === move.from && m.over === move.over && m.to === move.to;
    }
    return false;
  });

  if (!legal) {
    return { valid: false, state, error: 'Illegal move for Kaooa' };
  }

  const board = [...state.board];
  let crowsToPlace = state.crowsToPlace;
  let capturedCrows = state.capturedCrows;
  let vulturePlaced = state.vulturePlaced;
  let captured = false;

  if (move.type === 'place') {
    board[move.to] = state.turn;
    if (state.turn === 'crows') {
      crowsToPlace -= 1;
    } else {
      vulturePlaced = true;
    }
  } else if (move.type === 'move') {
    board[move.from] = null;
    board[move.to] = state.turn;
  } else if (move.type === 'capture') {
    board[move.from] = null;
    board[move.over] = null;
    board[move.to] = 'vulture';
    capturedCrows += 1;
    captured = true;
  }

  const nextTurn: KaooaSide = state.turn === 'crows' ? 'vulture' : 'crows';
  const movesSinceCapture =
    move.type === 'capture' || move.type === 'place' ? 0 : state.movesSinceCapture + 1;
  const nextState: KaooaState = {
    board,
    turn: nextTurn,
    crowsToPlace,
    capturedCrows,
    vulturePlaced,
    moveCount: state.moveCount + 1,
    movesSinceCapture,
    winner: null,
    winReason: null,
    lastMove: move,
  };

  if (capturedCrows >= 4) {
    nextState.winner = 'vulture';
    nextState.winReason = 'Vulture captured 4 Crows';
    return { valid: true, state: nextState, captured };
  }

  // Check if next player has zero legal moves
  const nextMoves = getKaooaValidMoves(nextState);
  if (nextMoves.length === 0) {
    nextState.winner = state.turn;
    nextState.winReason =
      nextTurn === 'vulture' ? 'Crows trapped the Vulture' : 'Crows have no legal moves';
    return { valid: true, state: nextState, captured };
  }

  if (movesSinceCapture >= 40) {
    nextState.winner = 'draw';
    nextState.winReason = '40 moves without placement or capture';
  }

  return { valid: true, state: nextState, captured };
}

function evaluateKaooa(state: KaooaState): number {
  if (state.winner === 'vulture') return 1000 - state.moveCount;
  if (state.winner === 'crows') return -1000 + state.moveCount;
  if (state.winner === 'draw') return 0;

  let score = state.capturedCrows * 160;
  const vIdx = state.board.indexOf('vulture');
  if (vIdx !== -1) {
    let vMobility = 0;
    let vCaptures = 0;
    for (const n of KAOOA_ADJACENCY[vIdx]) {
      if (state.board[n] === null) vMobility += 1;
    }
    for (const [from, over, to] of KAOOA_JUMPS) {
      if (from === vIdx && state.board[over] === 'crows' && state.board[to] === null) {
        vCaptures += 1;
      }
    }
    score += vMobility * 22 + vCaptures * 45;
  }
  return score;
}

function alphabetaKaooa(
  state: KaooaState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingVulture: boolean,
): number {
  if (depth === 0 || state.winner !== null) return evaluateKaooa(state);
  const moves = getKaooaValidMoves(state);
  if (moves.length === 0) return evaluateKaooa(state);

  if (maximizingVulture) {
    let val = -Infinity;
    for (const m of moves) {
      const res = applyKaooaMove(state, m);
      val = Math.max(val, alphabetaKaooa(res.state, depth - 1, alpha, beta, false));
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return val;
  } else {
    let val = Infinity;
    for (const m of moves) {
      const res = applyKaooaMove(state, m);
      val = Math.min(val, alphabetaKaooa(res.state, depth - 1, alpha, beta, true));
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return val;
  }
}

export function getKaooaBotMove(state: KaooaState, difficulty: BotDifficulty): KaooaMove | null {
  const moves = getKaooaValidMoves(state);
  if (moves.length === 0) return null;

  if (difficulty === 'easy' && Math.random() < 0.45) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 4 : 6;
  const maximizing = state.turn === 'vulture';

  // Prioritize capture moves first for better alpha-beta pruning
  const ordered = [...moves].sort((a, b) => (a.type === 'capture' ? -1 : b.type === 'capture' ? 1 : 0));

  let bestMove = ordered[0];
  let bestScore = maximizing ? -Infinity : Infinity;

  for (const m of ordered) {
    const res = applyKaooaMove(state, m);
    const score = alphabetaKaooa(res.state, depth - 1, -Infinity, Infinity, !maximizing);
    const jitter = difficulty === 'hard' ? 0 : (Math.random() - 0.5) * 6;
    const adjusted = score + jitter;
    if (maximizing ? adjusted > bestScore : adjusted < bestScore) {
      bestScore = adjusted;
      bestMove = m;
    }
  }
  return bestMove;
}
