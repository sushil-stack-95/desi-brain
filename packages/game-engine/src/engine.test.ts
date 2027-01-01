import { describe, expect, it } from 'vitest';
import {
  applyBaghBakriMove,
  applyChaturangaMove,
  applyChessMove,
  applyKaooaMove,
  applyNavakankariMove,
  applyPallanguzhiMove,
  BAGH_BAKRI_TOPOLOGIES,
  calculateElo,
  createBaghBakriState,
  createChaturangaState,
  createChessState,
  createKaooaState,
  createNavakankariState,
  createPallanguzhiState,
  getBaghBakriBotMove,
  getBaghBakriValidMoves,
  getChaturangaBotMove,
  getChaturangaValidMoves,
  getChessBotMove,
  getChessValidMoves,
  getKaooaBotMove,
  getKaooaValidMoves,
  getNavakankariBotMove,
  getNavakankariValidMoves,
  getPallanguzhiBotMove,
  getPallanguzhiValidMoves,
  KAOOA_LINES,
  NAVAKANKARI_TOPOLOGIES,
} from './index.js';

describe('Elo rating', () => {
  it('updates symmetrically on a win and draw', () => {
    const res = calculateElo(1200, 1200, 1);
    expect(res.deltaA).toBe(16);
    expect(res.deltaB).toBe(-16);
    expect(res.newRatingA).toBe(1216);
    expect(res.newRatingB).toBe(1184);

    const draw = calculateElo(1200, 1200, 0.5);
    expect(draw.deltaA).toBe(0);
    expect(draw.deltaB).toBe(0);
  });
});

describe('Kaooa (Vulture & Crows)', () => {
  it('has 5 collinear lines of 4 points and allows initial placement + jump capture', () => {
    expect(KAOOA_LINES).toHaveLength(5);
    let state = createKaooaState();
    expect(getKaooaValidMoves(state)).toHaveLength(10);

    state = applyKaooaMove(state, { type: 'place', to: 5 }).state;
    state = applyKaooaMove(state, { type: 'place', to: 0 }).state;
    state = applyKaooaMove(state, { type: 'place', to: 9 }).state;

    const vMoves = getKaooaValidMoves(state);
    const cap = vMoves.find((m) => m.type === 'capture' && m.from === 0 && m.over === 5 && m.to === 6);
    expect(cap).toBeDefined();

    const afterCap = applyKaooaMove(state, cap!);
    expect(afterCap.valid).toBe(true);
    expect(afterCap.captured).toBe(true);
    expect(afterCap.state.capturedCrows).toBe(1);
  });

  it('declares Vulture win on 4 captures, Crows win when trapped, and draw on 40 quiet moves', () => {
    // 4 captures -> Vulture wins
    const preWin = {
      ...createKaooaState(),
      board: ['vulture', null, null, null, null, 'crows', null, null, null, null] as ReturnType<typeof createKaooaState>['board'],
      turn: 'vulture' as const,
      crowsToPlace: 3,
      capturedCrows: 3,
      vulturePlaced: true,
    };
    const winRes = applyKaooaMove(preWin, { type: 'capture', from: 0, over: 5, to: 6 });
    expect(winRes.state.winner).toBe('vulture');

    // Crows trap Vulture at tip 0 by blocking 5, 6, 9, 8
    const trapState = {
      ...createKaooaState(),
      board: ['vulture', null, null, null, null, 'crows', 'crows', null, 'crows', null] as ReturnType<typeof createKaooaState>['board'],
      turn: 'crows' as const,
      crowsToPlace: 1,
      vulturePlaced: true,
    };
    const trapped = applyKaooaMove(trapState, { type: 'place', to: 9 });
    expect(trapped.state.winner).toBe('crows');

    // 40 quiet moves -> Draw
    const quiet = {
      ...createKaooaState(),
      board: ['vulture', 'crows', null, null, null, null, null, null, null, null] as ReturnType<typeof createKaooaState>['board'],
      turn: 'vulture' as const,
      crowsToPlace: 0,
      vulturePlaced: true,
      movesSinceCapture: 39,
    };
    const drawn = applyKaooaMove(quiet, { type: 'move', from: 0, to: 5 });
    expect(drawn.state.winner).toBe('draw');
  });

  it('bot picks a legal move', () => {
    const state = createKaooaState();
    const move = getKaooaBotMove(state, 'medium');
    expect(move).not.toBeNull();
    expect(applyKaooaMove(state, move!).valid).toBe(true);
  });
});

describe('Navakankari (Char-Bhar)', () => {
  it('supports 6mens, 9mens, and 12mens topologies with mill detection and removal', () => {
    expect(NAVAKANKARI_TOPOLOGIES['6mens'].points).toHaveLength(16);
    expect(NAVAKANKARI_TOPOLOGIES['9mens'].points).toHaveLength(24);
    expect(NAVAKANKARI_TOPOLOGIES['12mens'].mills.length).toBeGreaterThan(
      NAVAKANKARI_TOPOLOGIES['9mens'].mills.length,
    );

    let s = createNavakankariState({ variant: '9mens', flyingRule: true });
    s = applyNavakankariMove(s, { type: 'place', to: 0 }).state;
    s = applyNavakankariMove(s, { type: 'place', to: 8 }).state;
    s = applyNavakankariMove(s, { type: 'place', to: 1 }).state;
    s = applyNavakankariMove(s, { type: 'place', to: 9 }).state;

    const millRes = applyNavakankariMove(s, { type: 'place', to: 2 });
    expect(millRes.formedMill).toBe(true);
    expect(millRes.state.phase).toBe('removing');

    const afterRem = applyNavakankariMove(millRes.state, { type: 'remove', target: 8 });
    expect(afterRem.captured).toBe(true);
    expect(afterRem.state.board[8]).toBeNull();
  });

  it('declares draw on 12mens full-board deadlock and supports flying rule', () => {
    // Full-board deadlock on 24th placement without mill -> Draw
    // Mills containing 23 are [22,23,16] and [7,15,23]; make one node in each 'p1' so placing 'p2' at 23 forms no mill
    const board = Array(24).fill('p1') as ReturnType<typeof createNavakankariState>['board'];
    board[23] = null;
    board[16] = 'p2';
    board[15] = 'p2';
    const deadlockPre = {
      ...createNavakankariState({ variant: '12mens', flyingRule: true }),
      board,
      turn: 'p2' as const,
      phase: 'placing' as const,
      piecesToPlace: { p1: 0, p2: 1 },
    };
    const res = applyNavakankariMove(deadlockPre, { type: 'place', to: 23 });
    expect(res.state.winner).toBe('draw');

    // Flying rule allows jumping to any empty node when down to 3 stones
    const flyBoard = Array(24).fill(null) as ReturnType<typeof createNavakankariState>['board'];
    flyBoard[0] = 'p1';
    flyBoard[4] = 'p1';
    flyBoard[12] = 'p1';
    flyBoard[2] = 'p2';
    flyBoard[10] = 'p2';
    flyBoard[18] = 'p2';
    flyBoard[20] = 'p2';
    const flyState = {
      ...createNavakankariState({ variant: '9mens', flyingRule: true }),
      board: flyBoard,
      turn: 'p1' as const,
      phase: 'moving' as const,
      piecesToPlace: { p1: 0, p2: 0 },
    };
    const flyMoves = getNavakankariValidMoves(flyState);
    expect(flyMoves.some((m) => m.type === 'move' && m.from === 0 && m.to === 23)).toBe(true);
  });

  it('bot returns valid move', () => {
    const s = createNavakankariState({ variant: '12mens', flyingRule: true });
    const m = getNavakankariBotMove(s, 'medium');
    expect(m).not.toBeNull();
    expect(applyNavakankariMove(s, m!).valid).toBe(true);
  });
});

describe('Bagh-Bakri (Aadu Puli Attam)', () => {
  it('initializes standard 23-node (3T/15G) and mini 13-node (2T/8G) boards', () => {
    expect(BAGH_BAKRI_TOPOLOGIES.standard.points).toHaveLength(23);
    expect(BAGH_BAKRI_TOPOLOGIES.mini.points).toHaveLength(13);

    let s = createBaghBakriState({ variant: 'standard' });
    s = applyBaghBakriMove(s, { type: 'place', to: 2 }).state;
    const tigerMoves = getBaghBakriValidMoves(s);
    const cap = tigerMoves.find((m) => m.type === 'capture' && m.from === 0 && m.over === 2 && m.to === 8);
    expect(cap).toBeDefined();

    const afterCap = applyBaghBakriMove(s, cap!);
    expect(afterCap.captured).toBe(true);
    expect(afterCap.state.capturedGoats).toBe(1);
  });

  it('detects Tiger capture win and Goat trap win', () => {
    // Mini variant: 4th capture wins for Tigers
    const preWin = {
      ...createBaghBakriState({ variant: 'mini' }),
      turn: 'tiger' as const,
      capturedGoats: 3,
      goatsToPlace: 2,
    };
    preWin.board[1] = 'goat';
    const res = applyBaghBakriMove(preWin, { type: 'capture', from: 0, over: 1, to: 5 });
    expect(res.state.winner).toBe('tiger');

    // Goats trap all Tigers on Mini board
    const trapBoard = Array(13).fill('goat') as ReturnType<typeof createBaghBakriState>['board'];
    trapBoard[0] = 'tiger';
    trapBoard[2] = 'tiger';
    trapBoard[12] = null; // 1 empty spot left far away for Goat placement
    const preTrap = {
      ...createBaghBakriState({ variant: 'mini' }),
      board: trapBoard,
      turn: 'goat' as const,
      goatsToPlace: 1,
    };
    const trapRes = applyBaghBakriMove(preTrap, { type: 'place', to: 12 });
    expect(trapRes.state.winner).toBe('goat');
  });

  it('bot finds valid move on mini variant', () => {
    const s = createBaghBakriState({ variant: 'mini' });
    const m = getBaghBakriBotMove(s, 'hard');
    expect(m).not.toBeNull();
    expect(applyBaghBakriMove(s, m!).valid).toBe(true);
  });
});

describe('Pallanguzhi (Alaguli Mane)', () => {
  it('conserves total seeds and finishes when a row empties', () => {
    const s = createPallanguzhiState({ pitsPerRow: 5, seedsPerPit: 4, direction: 'ccw' });
    expect(s.pits).toHaveLength(10);
    expect(getPallanguzhiValidMoves(s)).toHaveLength(5);

    const res = applyPallanguzhiMove(s, { pitIndex: 0 });
    expect(res.valid).toBe(true);
    const totalSeeds = res.state.pits.reduce((a, b) => a + b, 0) + res.state.scores.p1 + res.state.scores.p2;
    expect(totalSeeds).toBe(40);

    // End-of-game sweep when P1's only seed leaves P1 row empty
    const endPre = {
      ...createPallanguzhiState({ pitsPerRow: 5, seedsPerPit: 4, direction: 'ccw' }),
      pits: [0, 0, 0, 0, 1, 0, 2, 0, 0, 0],
      scores: { p1: 20, p2: 17 },
      turn: 'p1' as const,
    };
    const endRes = applyPallanguzhiMove(endPre, { pitIndex: 4 });
    expect(endRes.state.winner).toBe('p1');
    expect(endRes.state.scores.p1 + endRes.state.scores.p2).toBe(40);
  });

  it('bot selects valid pit', () => {
    const s = createPallanguzhiState({ pitsPerRow: 7, seedsPerPit: 5, direction: 'cw' });
    const m = getPallanguzhiBotMove(s, 'medium');
    expect(m).not.toBeNull();
    expect(applyPallanguzhiMove(s, m!).valid).toBe(true);
  });
});

describe('Chess & 4-Player Chaturanga', () => {
  it('plays valid 2P Chess moves, Scholar checkmate, underpromotion, and threefold repetition', () => {
    let s = createChessState();
    expect(getChessValidMoves(s).length).toBe(20);
    s = applyChessMove(s, { from: 'e2', to: 'e4' }).state;
    s = applyChessMove(s, { from: 'e7', to: 'e5' }).state;
    s = applyChessMove(s, { from: 'f1', to: 'c4' }).state;
    s = applyChessMove(s, { from: 'b8', to: 'c6' }).state;
    s = applyChessMove(s, { from: 'd1', to: 'h5' }).state;
    s = applyChessMove(s, { from: 'g8', to: 'f6' }).state;
    const mate = applyChessMove(s, { from: 'h5', to: 'f7' });
    expect(mate.state.winner).toBe('w');
    expect(mate.state.winReason).toBe('Checkmate');

    // Threefold repetition via stateless ChessState positionCounts
    let rep = createChessState();
    for (let i = 0; i < 2; i++) {
      rep = applyChessMove(rep, { from: 'g1', to: 'f3' }).state;
      rep = applyChessMove(rep, { from: 'g8', to: 'f6' }).state;
      rep = applyChessMove(rep, { from: 'f3', to: 'g1' }).state;
      rep = applyChessMove(rep, { from: 'f6', to: 'g8' }).state;
    }
    expect(rep.winner).toBe('draw');
    expect(rep.winReason).toBe('Threefold repetition');

    // Underpromotion to Knight
    const promoPre = createChessState('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const promoRes = applyChessMove(promoPre, { from: 'a7', to: 'a8', promotion: 'n' });
    expect(promoRes.valid).toBe(true);
    expect(promoRes.state.lastMove?.san).toContain('=N');
  });

  it('Chess bot finds legal moves across beginner, medium, and master tiers', () => {
    const s = createChessState();
    for (const tier of ['beginner', 'medium', 'master'] as const) {
      const m = getChessBotMove(s, tier);
      expect(m).not.toBeNull();
      expect(applyChessMove(s, m!).valid).toBe(true);
    }
  });

  it('4P Chaturanga rotates turns, eliminates on Raja capture, wins 2v2, and skips 0-move armies', () => {
    let s = createChaturangaState('4p_2v2');
    expect(s.turn).toBe('red');
    const redMoves = getChaturangaValidMoves(s);
    s = applyChaturangaMove(s, redMoves[0]).state;
    expect(s.turn).toBe('green');

    const greenMove = getChaturangaBotMove(s, 'medium');
    s = applyChaturangaMove(s, greenMove!).state;
    expect(s.turn).toBe('yellow');

    // 2v2 Raja capture eliminates Blue and wins if Green was already eliminated
    const almostWin = createChaturangaState('4p_2v2');
    almostWin.eliminated.green = true;
    almostWin.board = almostWin.board.map((row) =>
      row.map((cell) => (cell?.color === 'green' ? null : cell)),
    );
    // Place Red Rook right next to Blue King at (4,7)
    almostWin.board[4][6] = { color: 'red', type: 'R' };
    const win2v2 = applyChaturangaMove(almostWin, {
      from: { row: 4, col: 6 },
      to: { row: 4, col: 7 },
    });
    expect(win2v2.state.winner).toBe('team_ry');

    // 0-move skip: Green has no pieces (not marked eliminated) -> skips directly to Yellow
    const skipState = createChaturangaState('4p_ffa');
    skipState.board = skipState.board.map((row) =>
      row.map((cell) => (cell?.color === 'green' ? null : cell)),
    );
    const afterRed = applyChaturangaMove(skipState, {
      from: { row: 6, col: 0 },
      to: { row: 5, col: 0 },
    });
    expect(afterRed.state.turn).toBe('yellow');
  });
});
