import { Chess } from 'chess.js';
import type { BotDifficulty, EngineMoveResult } from './types.js';

// ============================================================================
// 2-Player Classic Chess (powered by chess.js)
// ============================================================================

export type ChessColor = 'w' | 'b';

export interface ChessState {
  fen: string;
  turn: ChessColor;
  moveCount: number;
  inCheck: boolean;
  winner: ChessColor | 'draw' | null;
  winReason: string | null;
  positionCounts: Record<string, number>;
  lastMove?: { from: string; to: string; san: string };
}

export interface ChessMoveInput {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

function positionKeyFromFen(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

export function createChessState(fen?: string): ChessState {
  const chess = fen ? new Chess(fen) : new Chess();
  const initialFen = chess.fen();
  return {
    fen: initialFen,
    turn: chess.turn(),
    moveCount: 0,
    inCheck: chess.inCheck(),
    winner: null,
    winReason: null,
    positionCounts: { [positionKeyFromFen(initialFen)]: 1 },
  };
}

export function getChessValidMoves(state: ChessState, square?: string): ChessMoveInput[] {
  if (state.winner) return [];
  const chess = new Chess(state.fen);
  const verbose = chess.moves({
    verbose: true,
    ...(square ? { square: square as never } : {}),
  });
  return verbose.map((m) => ({
    from: m.from,
    to: m.to,
    ...(m.promotion ? { promotion: m.promotion as 'q' | 'r' | 'b' | 'n' } : {}),
  }));
}

export function applyChessMove(
  state: ChessState,
  move: ChessMoveInput,
): EngineMoveResult<ChessState> {
  if (state.winner) return { valid: false, state, error: 'Game already finished' };
  const chess = new Chess(state.fen);

  try {
    const result = chess.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion ?? 'q',
    });
    if (!result) return { valid: false, state, error: 'Illegal chess move' };

    const nextFen = chess.fen();
    const posKey = positionKeyFromFen(nextFen);
    const prevCounts = state.positionCounts ?? { [positionKeyFromFen(state.fen)]: 1 };
    const nextCounts = {
      ...prevCounts,
      [posKey]: (prevCounts[posKey] ?? 0) + 1,
    };

    let winner: ChessColor | 'draw' | null = null;
    let winReason: string | null = null;

    if (chess.isCheckmate()) {
      winner = result.color;
      winReason = 'Checkmate';
    } else if (chess.isStalemate()) {
      winner = 'draw';
      winReason = 'Stalemate';
    } else if (chess.isThreefoldRepetition() || nextCounts[posKey] >= 3) {
      winner = 'draw';
      winReason = 'Threefold repetition';
    } else if (chess.isInsufficientMaterial()) {
      winner = 'draw';
      winReason = 'Insufficient material';
    } else if (chess.isDraw()) {
      winner = 'draw';
      winReason = '50-move draw';
    }

    return {
      valid: true,
      captured: Boolean(result.captured),
      state: {
        fen: nextFen,
        turn: chess.turn(),
        moveCount: state.moveCount + 1,
        inCheck: chess.inCheck(),
        winner,
        winReason,
        positionCounts: nextCounts,
        lastMove: { from: result.from, to: result.to, san: result.san },
      },
    };
  } catch {
    return { valid: false, state, error: 'Illegal chess move' };
  }
}

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 28, 28, 10, 5, 5,
  0, 0, 0, 24, 24, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -30, 5, 12, 16, 16, 12, 5, -30,
  -30, 0, 16, 22, 22, 16, 0, -30,
  -30, 5, 16, 22, 22, 16, 5, -30,
  -30, 0, 12, 16, 16, 12, 0, -30,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

function evaluateChessBoard(chess: Chess, perspective: ChessColor): number {
  if (chess.isCheckmate()) {
    return chess.turn() === perspective ? -50000 : 50000;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const pstIdx = sq.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      let positional = 0;
      if (sq.type === 'p') positional = PAWN_PST[pstIdx];
      else if (sq.type === 'n') positional = KNIGHT_PST[pstIdx];
      else if (r >= 2 && r <= 5 && c >= 2 && c <= 5) positional = 14;
      const val = (PIECE_VALUES[sq.type] ?? 0) + positional;
      score += sq.color === perspective ? val : -val;
    }
  }
  return score;
}

function orderChessMoves(moves: ReturnType<Chess['moves']> extends (infer T)[] ? T[] : never[]): void {
  moves.sort((a, b) => {
    const aObj = a as { captured?: string; piece?: string; san?: string };
    const bObj = b as { captured?: string; piece?: string; san?: string };
    const aScore =
      (aObj.captured ? (PIECE_VALUES[aObj.captured] ?? 0) * 10 - (PIECE_VALUES[aObj.piece ?? 'p'] ?? 0) : 0) +
      (aObj.san?.includes('+') ? 250 : 0);
    const bScore =
      (bObj.captured ? (PIECE_VALUES[bObj.captured] ?? 0) * 10 - (PIECE_VALUES[bObj.piece ?? 'p'] ?? 0) : 0) +
      (bObj.san?.includes('+') ? 250 : 0);
    return bScore - aScore;
  });
}

function alphabetaChess(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  perspective: ChessColor,
  deadline: number,
): number {
  if (depth === 0 || chess.isGameOver() || Date.now() >= deadline) {
    return evaluateChessBoard(chess, perspective);
  }
  const moves = chess.moves({ verbose: true });
  orderChessMoves(moves);

  const maximizing = chess.turn() === perspective;
  if (maximizing) {
    let val = -Infinity;
    for (const m of moves) {
      chess.move(m);
      val = Math.max(val, alphabetaChess(chess, depth - 1, alpha, beta, perspective, deadline));
      chess.undo();
      alpha = Math.max(alpha, val);
      if (beta <= alpha || Date.now() >= deadline) break;
    }
    return val;
  } else {
    let val = Infinity;
    for (const m of moves) {
      chess.move(m);
      val = Math.min(val, alphabetaChess(chess, depth - 1, alpha, beta, perspective, deadline));
      chess.undo();
      beta = Math.min(beta, val);
      if (beta <= alpha || Date.now() >= deadline) break;
    }
    return val;
  }
}

export function getChessBotMove(state: ChessState, difficulty: BotDifficulty): ChessMoveInput | null {
  if (state.winner) return null;
  const chess = new Chess(state.fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  if ((difficulty === 'beginner' || difficulty === 'easy') && Math.random() < (difficulty === 'beginner' ? 0.75 : 0.45)) {
    const pick = moves[Math.floor(Math.random() * moves.length)];
    return {
      from: pick.from,
      to: pick.to,
      ...(pick.promotion ? { promotion: pick.promotion as 'q' | 'r' | 'b' | 'n' } : {}),
    };
  }

  const perspective = chess.turn();
  const depth =
    difficulty === 'beginner' || difficulty === 'easy'
      ? 1
      : difficulty === 'medium'
        ? 2
        : 3;
  orderChessMoves(moves);

  const deadline = Date.now() + (difficulty === 'master' ? 750 : 400);
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const score =
      alphabetaChess(chess, depth - 1, -Infinity, Infinity, perspective, deadline) +
      (difficulty === 'hard' || difficulty === 'master' ? 0 : (Math.random() - 0.5) * 15);
    chess.undo();
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
    if (Date.now() >= deadline) break;
  }

  return {
    from: best.from,
    to: best.to,
    ...(best.promotion ? { promotion: best.promotion as 'q' | 'r' | 'b' | 'n' } : {}),
  };
}

// ============================================================================
// 4-Player Chaturanga (Chaturaji on 8x8 board: Free-for-All & 2v2)
// ============================================================================

export type ChaturangaColor = 'red' | 'green' | 'yellow' | 'blue';
export type ChaturangaMode = '4p_ffa' | '4p_2v2';
export type ChaturangaPieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';

export interface ChaturangaPiece {
  color: ChaturangaColor;
  type: ChaturangaPieceType;
}

export interface ChaturangaCoord {
  row: number;
  col: number;
}

export interface ChaturangaMove {
  from: ChaturangaCoord;
  to: ChaturangaCoord;
}

export interface ChaturangaState {
  mode: ChaturangaMode;
  board: (ChaturangaPiece | null)[][];
  turn: ChaturangaColor;
  eliminated: Record<ChaturangaColor, boolean>;
  scores: Record<ChaturangaColor, number>;
  moveCount: number;
  winner: ChaturangaColor | 'team_ry' | 'team_gb' | 'draw' | null;
  winReason: string | null;
  lastMove?: ChaturangaMove;
}

export const CHATURANGA_ORDER: ChaturangaColor[] = ['red', 'green', 'yellow', 'blue'];

const CHATURANGA_VALUES: Record<ChaturangaPieceType, number> = {
  P: 1,
  B: 3,
  N: 3,
  R: 5,
  Q: 9,
  K: 10,
};

function areAllies(a: ChaturangaColor, b: ChaturangaColor, mode: ChaturangaMode): boolean {
  if (a === b) return true;
  if (mode !== '4p_2v2') return false;
  const ry = (c: ChaturangaColor) => c === 'red' || c === 'yellow';
  return ry(a) === ry(b);
}

export function createChaturangaState(mode: ChaturangaMode = '4p_ffa'): ChaturangaState {
  const board: (ChaturangaPiece | null)[][] = Array.from({ length: 8 }, () =>
    Array<ChaturangaPiece | null>(8).fill(null),
  );

  // Red (bottom-left), pawns move up (-1, 0)
  board[7][0] = { color: 'red', type: 'R' };
  board[7][1] = { color: 'red', type: 'N' };
  board[7][2] = { color: 'red', type: 'B' };
  board[7][3] = { color: 'red', type: 'K' };
  for (let c = 0; c <= 3; c++) board[6][c] = { color: 'red', type: 'P' };

  // Green (top-left), pawns move right (0, +1)
  board[0][0] = { color: 'green', type: 'R' };
  board[1][0] = { color: 'green', type: 'N' };
  board[2][0] = { color: 'green', type: 'B' };
  board[3][0] = { color: 'green', type: 'K' };
  for (let r = 0; r <= 3; r++) board[r][1] = { color: 'green', type: 'P' };

  // Yellow (top-right), pawns move down (+1, 0)
  board[0][4] = { color: 'yellow', type: 'K' };
  board[0][5] = { color: 'yellow', type: 'B' };
  board[0][6] = { color: 'yellow', type: 'N' };
  board[0][7] = { color: 'yellow', type: 'R' };
  for (let c = 4; c <= 7; c++) board[1][c] = { color: 'yellow', type: 'P' };

  // Blue (bottom-right), pawns move left (0, -1)
  board[4][7] = { color: 'blue', type: 'K' };
  board[5][7] = { color: 'blue', type: 'B' };
  board[6][7] = { color: 'blue', type: 'N' };
  board[7][7] = { color: 'blue', type: 'R' };
  for (let r = 4; r <= 7; r++) board[r][6] = { color: 'blue', type: 'P' };

  return {
    mode,
    board,
    turn: 'red',
    eliminated: { red: false, green: false, yellow: false, blue: false },
    scores: { red: 0, green: 0, yellow: 0, blue: 0 },
    moveCount: 0,
    winner: null,
    winReason: null,
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function pawnDir(color: ChaturangaColor): [number, number] {
  switch (color) {
    case 'red':
      return [-1, 0];
    case 'green':
      return [0, 1];
    case 'yellow':
      return [1, 0];
    case 'blue':
      return [0, -1];
  }
}

export function getChaturangaValidMoves(
  state: ChaturangaState,
  fromSquare?: ChaturangaCoord,
): ChaturangaMove[] {
  if (state.winner) return [];
  const moves: ChaturangaMove[] = [];
  const color = state.turn;
  if (state.eliminated[color]) return [];

  const addSliding = (r: number, c: number, dirs: [number, number][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = state.board[nr][nc];
        if (!target) {
          moves.push({ from: { row: r, col: c }, to: { row: nr, col: nc } });
        } else {
          if (!areAllies(color, target.color, state.mode)) {
            moves.push({ from: { row: r, col: c }, to: { row: nr, col: nc } });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (fromSquare && (fromSquare.row !== r || fromSquare.col !== c)) continue;
      const p = state.board[r][c];
      if (!p || p.color !== color) continue;

      if (p.type === 'K') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = state.board[nr][nc];
            if (!target || !areAllies(color, target.color, state.mode)) {
              moves.push({ from: { row: r, col: c }, to: { row: nr, col: nc } });
            }
          }
        }
      } else if (p.type === 'N') {
        const jumps: [number, number][] = [
          [-2, -1],
          [-2, 1],
          [-1, -2],
          [-1, 2],
          [1, -2],
          [1, 2],
          [2, -1],
          [2, 1],
        ];
        for (const [dr, dc] of jumps) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = state.board[nr][nc];
          if (!target || !areAllies(color, target.color, state.mode)) {
            moves.push({ from: { row: r, col: c }, to: { row: nr, col: nc } });
          }
        }
      } else if (p.type === 'R') {
        addSliding(r, c, [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]);
      } else if (p.type === 'B') {
        addSliding(r, c, [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ]);
      } else if (p.type === 'Q') {
        addSliding(r, c, [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ]);
      } else if (p.type === 'P') {
        const [dr, dc] = pawnDir(color);
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && !state.board[nr][nc]) {
          moves.push({ from: { row: r, col: c }, to: { row: nr, col: nc } });
        }
        // Diagonal captures perpendicular to forward vector
        const capOffsets: [number, number][] =
          dr !== 0
            ? [
                [dr, -1],
                [dr, 1],
              ]
            : [
                [-1, dc],
                [1, dc],
              ];
        for (const [cdr, cdc] of capOffsets) {
          const cr = r + cdr;
          const cc = c + cdc;
          if (!inBounds(cr, cc)) continue;
          const target = state.board[cr][cc];
          if (target && !areAllies(color, target.color, state.mode)) {
            moves.push({ from: { row: r, col: c }, to: { row: cr, col: cc } });
          }
        }
      }
    }
  }
  return moves;
}

function shouldPromote(color: ChaturangaColor, row: number, col: number): boolean {
  if (color === 'red') return row === 0;
  if (color === 'green') return col === 7;
  if (color === 'yellow') return row === 7;
  return col === 0;
}

export function applyChaturangaMove(
  state: ChaturangaState,
  move: ChaturangaMove,
): EngineMoveResult<ChaturangaState> {
  if (state.winner) return { valid: false, state, error: 'Game already finished' };

  const legal = getChaturangaValidMoves(state, move.from).some(
    (m) => m.to.row === move.to.row && m.to.col === move.to.col,
  );
  if (!legal) return { valid: false, state, error: 'Illegal Chaturanga move' };

  const board = state.board.map((r) => [...r]);
  const eliminated = { ...state.eliminated };
  const scores = { ...state.scores };

  const mover = board[move.from.row][move.from.col]!;
  const target = board[move.to.row][move.to.col];
  let captured = false;

  if (target) {
    captured = true;
    scores[state.turn] += CHATURANGA_VALUES[target.type];
    if (target.type === 'K') {
      eliminated[target.color] = true;
      // Clear eliminated army's pieces so the board stays clean
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c]?.color === target.color) {
            board[r][c] = null;
          }
        }
      }
    }
  }

  board[move.from.row][move.from.col] = null;
  const promotedType: ChaturangaPieceType =
    mover.type === 'P' && shouldPromote(mover.color, move.to.row, move.to.col) ? 'Q' : mover.type;
  board[move.to.row][move.to.col] = { color: mover.color, type: promotedType };

  let winner: ChaturangaColor | 'team_ry' | 'team_gb' | 'draw' | null = null;
  let winReason: string | null = null;

  if (state.mode === '4p_2v2') {
    const ryAlive = !eliminated.red || !eliminated.yellow;
    const gbAlive = !eliminated.green || !eliminated.blue;
    if (!gbAlive) {
      winner = 'team_ry';
      winReason = 'Red & Yellow captured both opposing Rajas';
    } else if (!ryAlive) {
      winner = 'team_gb';
      winReason = 'Green & Blue captured both opposing Rajas';
    }
  } else {
    const alive = CHATURANGA_ORDER.filter((c) => !eliminated[c]);
    if (alive.length === 1) {
      winner = alive[0];
      winReason = `${alive[0].toUpperCase()} is the last Raja standing`;
    }
  }

  // Advance turn to next active player that actually has >= 1 legal move
  let nextIdx = (CHATURANGA_ORDER.indexOf(state.turn) + 1) % 4;
  let foundMovable = false;
  if (!winner) {
    for (let i = 0; i < 4; i++) {
      const candidateColor = CHATURANGA_ORDER[nextIdx];
      if (!eliminated[candidateColor]) {
        const probeState: ChaturangaState = {
          mode: state.mode,
          board,
          turn: candidateColor,
          eliminated,
          scores,
          moveCount: state.moveCount + 1,
          winner: null,
          winReason: null,
        };
        if (getChaturangaValidMoves(probeState).length > 0) {
          foundMovable = true;
          break;
        }
      }
      nextIdx = (nextIdx + 1) % 4;
    }
    if (!foundMovable) {
      winner = 'draw';
      winReason = 'Stalemate — no active army has legal moves';
    }
  }

  return {
    valid: true,
    captured,
    state: {
      mode: state.mode,
      board,
      turn: CHATURANGA_ORDER[nextIdx],
      eliminated,
      scores,
      moveCount: state.moveCount + 1,
      winner,
      winReason,
      lastMove: move,
    },
  };
}

export function getChaturangaBotMove(
  state: ChaturangaState,
  difficulty: BotDifficulty,
): ChaturangaMove | null {
  const moves = getChaturangaValidMoves(state);
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  let bestMove = moves[0];
  let bestScore = -Infinity;
  const color = state.turn;

  for (const m of moves) {
    const target = state.board[m.to.row][m.to.col];
    const capScore = target ? CHATURANGA_VALUES[target.type] * 25 : 0;
    const centerDist = Math.abs(3.5 - m.to.row) + Math.abs(3.5 - m.to.col);
    const posScore = (7 - centerDist) * 2;
    const jitter = difficulty === 'medium' ? Math.random() * 8 : Math.random() * 2;

    // Avoid walking King into adjacent enemy capture on hard
    const res = applyChaturangaMove(state, m);
    let riskPenalty = 0;
    if (difficulty === 'hard') {
      const nextMoves = getChaturangaValidMoves(res.state);
      for (const nm of nextMoves) {
        const victim = res.state.board[nm.to.row][nm.to.col];
        if (victim && victim.color === color) {
          riskPenalty = Math.max(riskPenalty, CHATURANGA_VALUES[victim.type] * 14);
        }
      }
    }

    const total = capScore + posScore - riskPenalty + jitter;
    if (total > bestScore) {
      bestScore = total;
      bestMove = m;
    }
  }
  return bestMove;
}
