import type { BoardPoint, BotDifficulty, EngineMoveResult } from './types.js';

export type NavakankariVariant = '6mens' | '9mens' | '12mens';
export type NavakankariPlayer = 'p1' | 'p2';
export type NavakankariPhase = 'placing' | 'moving' | 'removing';

export interface NavakankariConfig {
  variant: NavakankariVariant;
  flyingRule: boolean;
}

export interface NavakankariState {
  config: NavakankariConfig;
  board: (NavakankariPlayer | null)[];
  turn: NavakankariPlayer;
  phase: NavakankariPhase;
  piecesToPlace: Record<NavakankariPlayer, number>;
  capturedCount: Record<NavakankariPlayer, number>;
  moveCount: number;
  movesSinceCapture: number;
  winner: NavakankariPlayer | 'draw' | null;
  winReason: string | null;
  lastMove?: NavakankariMove;
}

export type NavakankariMove =
  | { type: 'place'; to: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'remove'; target: number };

interface NavakankariTopology {
  points: BoardPoint[];
  edges: [number, number][];
  adjacency: Record<number, number[]>;
  mills: [number, number, number][];
  piecesPerPlayer: number;
}

function buildSquarePoints(rings: number[]): BoardPoint[] {
  const pts: BoardPoint[] = [];
  let id = 0;
  for (const offset of rings) {
    const min = offset;
    const max = 300 - offset;
    const mid = 150;
    const ringCoords: [number, number][] = [
      [min, min],
      [mid, min],
      [max, min],
      [max, mid],
      [max, max],
      [mid, max],
      [min, max],
      [min, mid],
    ];
    for (const [x, y] of ringCoords) {
      pts.push({ id: id++, x, y });
    }
  }
  return pts;
}

function buildTopology(variant: NavakankariVariant): NavakankariTopology {
  const ringCount = variant === '6mens' ? 2 : 3;
  const rings = variant === '6mens' ? [44, 98] : [26, 68, 110];
  const points = buildSquarePoints(rings);
  const edges: [number, number][] = [];
  const mills: [number, number, number][] = [];

  for (let r = 0; r < ringCount; r++) {
    const b = r * 8;
    for (let i = 0; i < 8; i++) {
      edges.push([b + i, b + ((i + 1) % 8)]);
    }
    mills.push([b + 0, b + 1, b + 2], [b + 2, b + 3, b + 4], [b + 4, b + 5, b + 6], [b + 6, b + 7, b + 0]);
  }

  // Orthogonal mid-side spokes
  for (const spoke of [1, 3, 5, 7]) {
    for (let r = 0; r < ringCount - 1; r++) {
      edges.push([r * 8 + spoke, (r + 1) * 8 + spoke]);
    }
    if (ringCount === 3) {
      mills.push([spoke, 8 + spoke, 16 + spoke]);
    }
  }

  // 12 Men's adds corner diagonals
  if (variant === '12mens') {
    for (const corner of [0, 2, 4, 6]) {
      edges.push([corner, 8 + corner], [8 + corner, 16 + corner]);
      mills.push([corner, 8 + corner, 16 + corner]);
    }
  }

  const adjSet: Record<number, Set<number>> = {};
  for (let i = 0; i < points.length; i++) adjSet[i] = new Set();
  for (const [a, b] of edges) {
    adjSet[a].add(b);
    adjSet[b].add(a);
  }
  const adjacency: Record<number, number[]> = {};
  for (let i = 0; i < points.length; i++) adjacency[i] = Array.from(adjSet[i]);

  return {
    points,
    edges,
    adjacency,
    mills,
    piecesPerPlayer: variant === '6mens' ? 6 : variant === '9mens' ? 9 : 12,
  };
}

export const NAVAKANKARI_TOPOLOGIES: Record<NavakankariVariant, NavakankariTopology> = {
  '6mens': buildTopology('6mens'),
  '9mens': buildTopology('9mens'),
  '12mens': buildTopology('12mens'),
};

export function createNavakankariState(
  config: NavakankariConfig = { variant: '9mens', flyingRule: true },
): NavakankariState {
  const topo = NAVAKANKARI_TOPOLOGIES[config.variant];
  return {
    config,
    board: Array<NavakankariPlayer | null>(topo.points.length).fill(null),
    turn: 'p1',
    phase: 'placing',
    piecesToPlace: { p1: topo.piecesPerPlayer, p2: topo.piecesPerPlayer },
    capturedCount: { p1: 0, p2: 0 },
    moveCount: 0,
    movesSinceCapture: 0,
    winner: null,
    winReason: null,
  };
}

export function countPieces(board: (NavakankariPlayer | null)[], player: NavakankariPlayer): number {
  let c = 0;
  for (const cell of board) if (cell === player) c += 1;
  return c;
}

export function isInMill(
  board: (NavakankariPlayer | null)[],
  node: number,
  player: NavakankariPlayer,
  variant: NavakankariVariant,
): boolean {
  const topo = NAVAKANKARI_TOPOLOGIES[variant];
  return topo.mills.some(
    (mill) =>
      mill.includes(node) &&
      board[mill[0]] === player &&
      board[mill[1]] === player &&
      board[mill[2]] === player,
  );
}

export function getNavakankariValidMoves(state: NavakankariState): NavakankariMove[] {
  if (state.winner) return [];
  const topo = NAVAKANKARI_TOPOLOGIES[state.config.variant];
  const moves: NavakankariMove[] = [];

  if (state.phase === 'removing') {
    const opp: NavakankariPlayer = state.turn === 'p1' ? 'p2' : 'p1';
    const oppNodes: number[] = [];
    const nonMillNodes: number[] = [];
    for (let i = 0; i < state.board.length; i++) {
      if (state.board[i] === opp) {
        oppNodes.push(i);
        if (!isInMill(state.board, i, opp, state.config.variant)) {
          nonMillNodes.push(i);
        }
      }
    }
    const targets = nonMillNodes.length > 0 ? nonMillNodes : oppNodes;
    return targets.map((target) => ({ type: 'remove', target }));
  }

  if (state.phase === 'placing') {
    for (let i = 0; i < state.board.length; i++) {
      if (state.board[i] === null) moves.push({ type: 'place', to: i });
    }
    return moves;
  }

  // Moving phase
  const myPieces = countPieces(state.board, state.turn);
  const canFly = state.config.flyingRule && myPieces <= 3;

  for (let from = 0; from < state.board.length; from++) {
    if (state.board[from] !== state.turn) continue;
    if (canFly) {
      for (let to = 0; to < state.board.length; to++) {
        if (state.board[to] === null) moves.push({ type: 'move', from, to });
      }
    } else {
      for (const to of topo.adjacency[from]) {
        if (state.board[to] === null) moves.push({ type: 'move', from, to });
      }
    }
  }
  return moves;
}

export function applyNavakankariMove(
  state: NavakankariState,
  move: NavakankariMove,
): EngineMoveResult<NavakankariState> {
  if (state.winner) return { valid: false, state, error: 'Game already finished' };

  const legal = getNavakankariValidMoves(state).some((m) => {
    if (m.type !== move.type) return false;
    if (m.type === 'place' && move.type === 'place') return m.to === move.to;
    if (m.type === 'move' && move.type === 'move') return m.from === move.from && m.to === move.to;
    if (m.type === 'remove' && move.type === 'remove') return m.target === move.target;
    return false;
  });
  if (!legal) return { valid: false, state, error: 'Illegal Navakankari move' };

  const board = [...state.board];
  const piecesToPlace = { ...state.piecesToPlace };
  const capturedCount = { ...state.capturedCount };
  let turn: NavakankariPlayer = state.turn;
  let phase: NavakankariPhase = state.phase;
  let movesSinceCapture = state.movesSinceCapture + 1;
  let formedMill = false;
  let captured = false;

  if (move.type === 'place') {
    board[move.to] = state.turn;
    piecesToPlace[state.turn] -= 1;
    if (isInMill(board, move.to, state.turn, state.config.variant)) {
      formedMill = true;
      phase = 'removing';
    } else {
      turn = state.turn === 'p1' ? 'p2' : 'p1';
      phase = piecesToPlace.p1 === 0 && piecesToPlace.p2 === 0 ? 'moving' : 'placing';
    }
  } else if (move.type === 'move') {
    board[move.from] = null;
    board[move.to] = state.turn;
    if (isInMill(board, move.to, state.turn, state.config.variant)) {
      formedMill = true;
      phase = 'removing';
    } else {
      turn = state.turn === 'p1' ? 'p2' : 'p1';
      phase = 'moving';
    }
  } else if (move.type === 'remove') {
    board[move.target] = null;
    capturedCount[state.turn] += 1;
    movesSinceCapture = 0;
    captured = true;
    turn = state.turn === 'p1' ? 'p2' : 'p1';
    phase = piecesToPlace.p1 === 0 && piecesToPlace.p2 === 0 ? 'moving' : 'placing';
  }

  const nextState: NavakankariState = {
    config: state.config,
    board,
    turn,
    phase,
    piecesToPlace,
    capturedCount,
    moveCount: state.moveCount + 1,
    movesSinceCapture,
    winner: null,
    winReason: null,
    lastMove: move,
  };

  // Win checks only when we actually advance to next player (not inside 'removing')
  if (phase !== 'removing') {
    const opp = turn;
    const prev = opp === 'p1' ? 'p2' : 'p1';
    if (piecesToPlace[opp] === 0 && countPieces(board, opp) < 3) {
      nextState.winner = prev;
      nextState.winReason = 'Opponent reduced below 3 pieces';
      return { valid: true, state: nextState, captured, formedMill };
    }
    const nextMoves = getNavakankariValidMoves(nextState);
    if (nextMoves.length === 0) {
      // In 12 Men's, filling all 24 points without any mill leaves neither player able to move -> Draw
      const boardFull = board.every((cell) => cell !== null);
      if (boardFull) {
        nextState.winner = 'draw';
        nextState.winReason = 'All intersections filled (Deadlock Draw)';
      } else {
        nextState.winner = prev;
        nextState.winReason = 'Opponent has no legal moves';
      }
      return { valid: true, state: nextState, captured, formedMill };
    }
    if (movesSinceCapture >= 50) {
      nextState.winner = 'draw';
      nextState.winReason = '50 moves without capture';
    }
  }

  return { valid: true, state: nextState, captured, formedMill };
}

function evaluateNavakankari(state: NavakankariState, perspective: NavakankariPlayer): number {
  const opp: NavakankariPlayer = perspective === 'p1' ? 'p2' : 'p1';
  if (state.winner === perspective) return 5000 - state.moveCount;
  if (state.winner === opp) return -5000 + state.moveCount;
  if (state.winner === 'draw') return 0;

  const topo = NAVAKANKARI_TOPOLOGIES[state.config.variant];
  const myOnBoard = countPieces(state.board, perspective) + state.piecesToPlace[perspective];
  const oppOnBoard = countPieces(state.board, opp) + state.piecesToPlace[opp];

  let myMills = 0;
  let oppMills = 0;
  let myTwoInRow = 0;
  let oppTwoInRow = 0;

  for (const [a, b, c] of topo.mills) {
    const cells = [state.board[a], state.board[b], state.board[c]];
    const mc = cells.filter((x) => x === perspective).length;
    const oc = cells.filter((x) => x === opp).length;
    if (mc === 3) myMills += 1;
    else if (mc === 2 && oc === 0) myTwoInRow += 1;
    if (oc === 3) oppMills += 1;
    else if (oc === 2 && mc === 0) oppTwoInRow += 1;
  }

  return (
    (myOnBoard - oppOnBoard) * 140 +
    (myMills - oppMills) * 75 +
    (myTwoInRow - oppTwoInRow) * 28 +
    (state.phase === 'removing' && state.turn === perspective ? 120 : 0)
  );
}

function alphabetaNavakankari(
  state: NavakankariState,
  depth: number,
  alpha: number,
  beta: number,
  perspective: NavakankariPlayer,
): number {
  if (depth === 0 || state.winner !== null) return evaluateNavakankari(state, perspective);
  const moves = getNavakankariValidMoves(state);
  if (moves.length === 0) return evaluateNavakankari(state, perspective);

  const maximizing = state.turn === perspective;
  // Sort center/high-degree nodes and potential mills first before any branching cap
  const sorted =
    moves.length > 20 && depth <= 2
      ? [...moves].sort((a, b) => {
          const scoreMove = (m: NavakankariMove) => {
            if (m.type === 'remove') return 2;
            const sim = applyNavakankariMove(state, m);
            return sim.formedMill ? 1 : 0;
          };
          return scoreMove(b) - scoreMove(a);
        })
      : moves;
  const slice = sorted.length > 20 && depth <= 2 ? sorted.slice(0, 20) : sorted;

  if (maximizing) {
    let val = -Infinity;
    for (const m of slice) {
      const res = applyNavakankariMove(state, m);
      val = Math.max(val, alphabetaNavakankari(res.state, depth - 1, alpha, beta, perspective));
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return val;
  } else {
    let val = Infinity;
    for (const m of slice) {
      const res = applyNavakankariMove(state, m);
      val = Math.min(val, alphabetaNavakankari(res.state, depth - 1, alpha, beta, perspective));
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return val;
  }
}

export function getNavakankariBotMove(
  state: NavakankariState,
  difficulty: BotDifficulty,
): NavakankariMove | null {
  const moves = getNavakankariValidMoves(state);
  if (moves.length === 0) return null;

  if (difficulty === 'easy' && Math.random() < 0.45) {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const perspective = state.turn;
  const depth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;

  // Order mill-forming moves first
  const scoredMoves = moves.map((m) => {
    const res = applyNavakankariMove(state, m);
    const val = alphabetaNavakankari(res.state, depth - 1, -Infinity, Infinity, perspective);
    const bonus = res.formedMill ? 80 : 0;
    const jitter = difficulty === 'hard' ? 0 : (Math.random() - 0.5) * 10;
    return { move: m, score: val + bonus + jitter };
  });

  scoredMoves.sort((a, b) => b.score - a.score);
  return scoredMoves[0].move;
}
