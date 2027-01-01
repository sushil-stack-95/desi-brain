'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  getChaturangaValidMoves,
  type ChaturangaColor,
  type ChaturangaCoord,
  type ChaturangaMove,
  type ChaturangaState,
} from '@desi-brain/game-engine';
import { ChessPiece3D, type Piece3DType } from './ChessPiece3D';
import type { BoardTheme } from '@/lib/themes';

interface Props {
  state: ChaturangaState;
  theme: BoardTheme;
  showHints: boolean;
  disabled?: boolean;
  view3d?: boolean;
  onMove: (move: ChaturangaMove) => void;
}

export function Chaturanga4PBoard({ state, theme, showHints, disabled, view3d = true, onMove }: Props) {
  const [selected, setSelected] = useState<ChaturangaCoord | null>(null);

  useEffect(() => {
    setSelected(null);
  }, [state]);

  const legalTargets = useMemo(() => {
    if (!selected || disabled || state.winner) return new Map<string, ChaturangaMove>();
    const map = new Map<string, ChaturangaMove>();
    for (const m of getChaturangaValidMoves(state, selected)) {
      map.set(`${m.to.row}-${m.to.col}`, m);
    }
    return map;
  }, [state, selected, disabled]);

  const handleClick = (row: number, col: number) => {
    if (disabled || state.winner) return;
    const key = `${row}-${col}`;
    const move = legalTargets.get(key);
    if (move) {
      onMove(move);
      setSelected(null);
      return;
    }

    const piece = state.board[row][col];
    if (piece && piece.color === state.turn) {
      setSelected((prev) =>
        prev && prev.row === row && prev.col === col ? null : { row, col },
      );
      return;
    }
    setSelected(null);
  };

  return (
    <div className="board-stage-3d flex flex-col items-center gap-4">
      <div
        className={`board-slab-3d mx-auto grid w-full max-w-[472px] grid-cols-8 rounded-2xl border-4 p-0.5 ${
          view3d ? 'board-tilted-3d' : ''
        }`}
        style={{ borderColor: theme.boardLine, backgroundColor: theme.boardLine }}
      >
        {state.board.map((rowArr, r) =>
          rowArr.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSelected = selected?.row === r && selected?.col === c;
            const isTarget = legalTargets.has(`${r}-${c}`);
            const isOwnTurnPiece = Boolean(piece && piece.color === state.turn && !disabled && !state.winner);
            const cornerClass =
              r === 0 && c === 0
                ? 'rounded-tl-xl'
                : r === 0 && c === 7
                  ? 'rounded-tr-xl'
                  : r === 7 && c === 0
                    ? 'rounded-bl-xl'
                    : r === 7 && c === 7
                      ? 'rounded-br-xl'
                      : '';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                draggable={isOwnTurnPiece}
                onDragStart={() => {
                  if (isOwnTurnPiece) setSelected({ row: r, col: c });
                }}
                onDragOver={(e) => {
                  if (isTarget) e.preventDefault();
                }}
                onDrop={() => {
                  if (isTarget) handleClick(r, c);
                }}
                aria-label={`Row ${r + 1} Col ${c + 1}${piece ? ` ${piece.color} ${piece.type}` : ''}`}
                onClick={() => handleClick(r, c)}
                className={`group relative flex aspect-square items-center justify-center select-none ${cornerClass} ${
                  view3d ? 'tile-bevel-3d' : ''
                } ${isOwnTurnPiece || isTarget ? 'cursor-pointer' : 'cursor-default'}`}
                style={{
                  backgroundColor: isSelected
                    ? '#fde047'
                    : isDark
                      ? theme.chessDark
                      : theme.chessLight,
                }}
              >
                {piece && (
                  <ChessPiece3D
                    type={piece.type.toLowerCase() as Piece3DType}
                    color={piece.color}
                    selected={isSelected}
                    interactive={isOwnTurnPiece || isTarget}
                    view3d={view3d}
                  />
                )}
                {showHints && isTarget && (
                  <span
                    className={`pointer-events-none absolute rounded-full ${
                      piece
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

      {/* Army score strip */}
      <div className="grid w-full max-w-[416px] grid-cols-4 gap-2 text-center text-xs font-semibold">
        {(['red', 'green', 'yellow', 'blue'] as ChaturangaColor[]).map((c) => (
          <div
            key={c}
            className={`rounded-lg border px-1.5 py-1 capitalize ${
              state.turn === c ? 'ring-2 ring-emerald-500' : 'opacity-80'
            } ${state.eliminated[c] ? 'line-through opacity-40' : ''}`}
          >
            <div>{c}</div>
            <div className="text-[11px] opacity-75">{state.scores[c]} pts</div>
          </div>
        ))}
      </div>
    </div>
  );
}
