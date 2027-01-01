'use client';

import type { PallanguzhiMove, PallanguzhiState } from '@desi-brain/game-engine';
import type { BoardTheme } from '@/lib/themes';

interface Props {
  state: PallanguzhiState;
  theme: BoardTheme;
  showHints: boolean;
  disabled?: boolean;
  view3d?: boolean;
  onMove: (move: PallanguzhiMove) => void;
}

export function PallanguzhiBoard({
  state,
  theme,
  showHints,
  disabled,
  view3d = true,
  onMove,
}: Props) {
  const n = state.config.pitsPerRow;
  const topIndices = Array.from({ length: n }, (_, i) => n * 2 - 1 - i);
  const bottomIndices = Array.from({ length: n }, (_, i) => i);

  const renderPit = (idx: number, owner: 'p1' | 'p2') => {
    const seeds = state.pits[idx];
    const isTurnOwner = state.turn === owner && !disabled && !state.winner;
    const isClickable = isTurnOwner && seeds > 0;
    const wasLast = state.lastMove?.pitIndex === idx;

    return (
      <button
        key={idx}
        type="button"
        disabled={!isClickable}
        aria-label={`${owner === 'p1' ? 'Player 1' : 'Player 2'} pit ${(idx % n) + 1} with ${seeds} seeds`}
        onClick={() => isClickable && onMove({ pitIndex: idx })}
        className={`pit-bowl-3d relative flex h-16 w-full flex-col items-center justify-center rounded-full border-2 transition-all sm:h-20 ${
          isClickable ? 'cursor-pointer hover:-translate-y-0.5 hover:scale-[1.04] active:scale-95' : 'cursor-default opacity-85'
        }`}
        style={{
          backgroundColor: theme.nodeFill,
          borderColor:
            isClickable && showHints
              ? theme.hintGlow
              : wasLast
                ? theme.p2Color
                : theme.boardLine,
        }}
      >
        <span className="text-lg font-extrabold drop-shadow-xs">{seeds}</span>
        <div className="mt-1 flex max-w-[42px] flex-wrap justify-center gap-0.5">
          {Array.from({ length: Math.min(seeds, 10) }).map((_, sIdx) => {
            const baseSeedColor = owner === 'p1' ? theme.p1Color : theme.p2Color;
            return (
              <span
                key={sIdx}
                className="seed-orb-3d h-2.5 w-2 rounded-full transition-transform"
                style={{
                  transform: `rotate(${((sIdx * 37) % 50) - 25}deg)`,
                  background: `radial-gradient(circle at 32% 28%, #ffffff 0%, ${baseSeedColor} 45%, #000000 115%)`,
                }}
              />
            );
          })}
        </div>
      </button>
    );
  };

  return (
    <div className="board-stage-3d">
      <div
        className={`board-slab-3d mx-auto w-full max-w-[500px] rounded-3xl border-4 p-5 ${
          view3d ? 'board-tilted-3d' : ''
        }`}
        style={{ backgroundColor: theme.boardSurface, borderColor: theme.boardLine }}
      >
        <div className="mb-3 flex items-center justify-between text-xs font-semibold opacity-80">
          <span>Player 2 Captured: {state.scores.p2}</span>
          <span>
            Dir: {state.config.direction === 'ccw' ? 'Counter-Clockwise ↺' : 'Clockwise ↻'}
          </span>
        </div>

        <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {topIndices.map((idx) => renderPit(idx, 'p2'))}
        </div>

        <div className="my-3.5 border-t-2 border-dashed opacity-45" style={{ borderColor: theme.boardLine }} />

        <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {bottomIndices.map((idx) => renderPit(idx, 'p1'))}
        </div>

        <div className="mt-3 flex items-center justify-between text-xs font-semibold opacity-80">
          <span>Player 1 Captured: {state.scores.p1}</span>
          <span>{n === 7 ? 'Classic 2×7' : 'Fast 2×5'}</span>
        </div>
      </div>
    </div>
  );
}
