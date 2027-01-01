'use client';

import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  getChessValidMoves,
  type ChessMoveInput,
  type ChessState,
} from '@desi-brain/game-engine';
import { ChessPiece3D, type Piece3DType } from './ChessPiece3D';
import type { BoardTheme } from '@/lib/themes';

interface Props {
  state: ChessState;
  theme: BoardTheme;
  showHints: boolean;
  disabled?: boolean;
  flipped?: boolean;
  view3d?: boolean;
  onMove: (move: ChessMoveInput) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const PROMO_OPTIONS: { code: 'q' | 'r' | 'b' | 'n'; label: string }[] = [
  { code: 'q', label: 'Queen' },
  { code: 'r', label: 'Rook' },
  { code: 'b', label: 'Bishop' },
  { code: 'n', label: 'Knight' },
];

export function ChessBoard({ state, theme, showHints, disabled, flipped, view3d = true, onMove }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    setSelected(null);
    setPendingPromo(null);
  }, [state]);

  const board = useMemo(() => {
    const chess = new Chess(state.fen);
    return chess.board();
  }, [state.fen]);

  const legalTargets = useMemo(() => {
    if (!selected || disabled || state.winner) return new Map<string, ChessMoveInput[]>();
    const map = new Map<string, ChessMoveInput[]>();
    for (const m of getChessValidMoves(state, selected)) {
      const arr = map.get(m.to) ?? [];
      arr.push(m);
      map.set(m.to, arr);
    }
    return map;
  }, [state, selected, disabled]);

  const rowOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const colOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const handleSquareClick = (sq: string, pieceColor?: string) => {
    if (disabled || state.winner || pendingPromo) return;

    const moves = legalTargets.get(sq);
    if (moves && moves.length > 0) {
      if (moves.length > 1 && moves.some((m) => m.promotion)) {
        setPendingPromo({ from: moves[0].from, to: sq });
        return;
      }
      onMove(moves[0]);
      setSelected(null);
      return;
    }

    if (pieceColor === state.turn) {
      setSelected((prev) => (prev === sq ? null : sq));
      return;
    }

    setSelected(null);
  };

  return (
    <div className="board-stage-3d relative mx-auto w-full max-w-[472px]">
      <div
        className={`board-slab-3d grid w-full grid-cols-8 rounded-2xl border-4 p-0.5 ${
          view3d ? 'board-tilted-3d' : ''
        }`}
        style={{ borderColor: theme.boardLine, backgroundColor: theme.boardLine }}
      >
        {rowOrder.map((r, rIdx) =>
          colOrder.map((c, cIdx) => {
            const sqName = `${FILES[c]}${8 - r}`;
            const cell = board[r][c];
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected === sqName;
            const isTarget = legalTargets.has(sqName);
            const isLast =
              state.lastMove?.from === sqName || state.lastMove?.to === sqName;
            const coordColor = isDark ? theme.chessLight : theme.chessDark;
            const isOwnTurnPiece = Boolean(cell && cell.color === state.turn && !disabled && !state.winner);
            const cornerClass =
              rIdx === 0 && cIdx === 0
                ? 'rounded-tl-xl'
                : rIdx === 0 && cIdx === 7
                  ? 'rounded-tr-xl'
                  : rIdx === 7 && cIdx === 0
                    ? 'rounded-bl-xl'
                    : rIdx === 7 && cIdx === 7
                      ? 'rounded-br-xl'
                      : '';

            return (
              <button
                key={sqName}
                type="button"
                draggable={isOwnTurnPiece}
                onDragStart={() => {
                  if (isOwnTurnPiece) setSelected(sqName);
                }}
                onDragOver={(e) => {
                  if (isTarget) e.preventDefault();
                }}
                onDrop={() => {
                  if (isTarget) handleSquareClick(sqName, cell?.color);
                }}
                aria-label={`Square ${sqName}${cell ? ` ${cell.color === 'w' ? 'White' : 'Black'} ${cell.type}` : ''}`}
                onClick={() => handleSquareClick(sqName, cell?.color)}
                className={`group relative flex aspect-square items-center justify-center leading-none select-none transition-colors ${cornerClass} ${
                  view3d ? 'tile-bevel-3d' : ''
                } ${isOwnTurnPiece || isTarget ? 'cursor-pointer' : 'cursor-default'}`}
                style={{
                  backgroundColor: isSelected
                    ? '#fde047'
                    : isLast
                      ? isDark
                        ? '#a3a847'
                        : '#d8de7a'
                      : isDark
                        ? theme.chessDark
                        : theme.chessLight,
                }}
              >
                {cIdx === 0 && (
                  <span
                    className="pointer-events-none absolute top-0.5 left-1 text-[9px] font-bold opacity-80"
                    style={{ color: coordColor }}
                  >
                    {8 - r}
                  </span>
                )}
                {rIdx === 7 && (
                  <span
                    className="pointer-events-none absolute right-1 bottom-0.5 text-[9px] font-bold opacity-80"
                    style={{ color: coordColor }}
                  >
                    {FILES[c]}
                  </span>
                )}
                {cell && (
                  <ChessPiece3D
                    type={cell.type as Piece3DType}
                    color={cell.color}
                    selected={isSelected}
                    interactive={isOwnTurnPiece || isTarget}
                    view3d={view3d}
                  />
                )}
                {showHints && isTarget && (
                  <span
                    className={`pointer-events-none absolute rounded-full ${
                      cell
                        ? 'h-[86%] w-[86%] border-4 border-emerald-500/85 shadow-[0_0_10px_rgba(16,185,129,0.65)]'
                        : 'h-3.5 w-3.5 bg-gradient-to-br from-emerald-300 to-emerald-600 shadow-[0_2px_4px_rgba(0,0,0,0.45)]'
                    }`}
                  />
                )}
              </button>
            );
          }),
        )}
      </div>

      {/* Pawn Promotion Modal */}
      {pendingPromo && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-3 shadow-lg" style={{ borderColor: theme.boardLine, backgroundColor: theme.boardSurface }}>
          <span className="text-xs font-extrabold">Promote Pawn:</span>
          {PROMO_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                onMove({ from: pendingPromo.from, to: pendingPromo.to, promotion: opt.code });
                setPendingPromo(null);
                setSelected(null);
              }}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${theme.accent}`}
            >
              <ChessPiece3D type={opt.code} color={state.turn} view3d={false} compact />
              <span>{opt.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPendingPromo(null)}
            className="rounded-xl border px-2.5 py-1.5 text-xs font-bold"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
