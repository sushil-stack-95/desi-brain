'use client';

import { useEffect, useState } from 'react';
import {
  getKaooaValidMoves,
  KAOOA_LINES,
  KAOOA_POINTS,
  type KaooaMove,
  type KaooaState,
} from '@desi-brain/game-engine';
import { Svg3DDefs, Svg3DPiece } from './Svg3DDefs';
import type { BoardTheme } from '@/lib/themes';

interface Props {
  state: KaooaState;
  theme: BoardTheme;
  showHints: boolean;
  disabled?: boolean;
  flipped?: boolean;
  view3d?: boolean;
  onMove: (move: KaooaMove) => void;
}

export function KaooaBoard({ state, theme, showHints, disabled, flipped, view3d = true, onMove }: Props) {
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    setSelected(null);
  }, [state]);

  const validMoves = disabled ? [] : getKaooaValidMoves(state);
  const placementTargets = new Set(validMoves.filter((m) => m.type === 'place').map((m) => m.to));
  const selectableSources = new Set(
    validMoves.filter((m) => m.type === 'move' || m.type === 'capture').map((m) => (m as { from: number }).from),
  );

  const destinationMoves = new Map<number, KaooaMove>();
  if (selected !== null) {
    for (const m of validMoves) {
      if ((m.type === 'move' || m.type === 'capture') && m.from === selected) {
        destinationMoves.set(m.to, m);
      }
    }
  }

  const handlePointClick = (idx: number) => {
    if (disabled || state.winner) return;
    if (placementTargets.has(idx)) {
      onMove({ type: 'place', to: idx });
      setSelected(null);
      return;
    }
    const destMove = destinationMoves.get(idx);
    if (destMove) {
      onMove(destMove);
      setSelected(null);
      return;
    }
    if (selectableSources.has(idx)) {
      setSelected((prev) => (prev === idx ? null : idx));
      return;
    }
    setSelected(null);
  };

  const hintSet = new Set<number>();
  if (showHints) {
    if (placementTargets.size > 0) placementTargets.forEach((p) => hintSet.add(p));
    else if (selected !== null) destinationMoves.forEach((_, k) => hintSet.add(k));
    else selectableSources.forEach((s) => hintSet.add(s));
  }

  return (
    <div className="board-stage-3d flex flex-col items-center">
      <div
        className={`board-slab-3d rounded-3xl border-4 p-2.5 ${view3d ? 'board-tilted-3d' : ''}`}
        style={{ borderColor: theme.boardLine, backgroundColor: theme.boardSurface }}
      >
        <svg
          viewBox="0 0 300 300"
          role="img"
          aria-label="Kaooa star board"
          className={`w-full max-w-[380px] rounded-2xl transition-transform duration-500 ${
            flipped ? 'rotate-180' : ''
          }`}
          style={{ backgroundColor: theme.boardSurface }}
        >
          <Svg3DDefs idPrefix="kaooa" theme={theme} />

          {/* Carved inlay grooves */}
          {KAOOA_LINES.map((line, i) => {
            const pA = KAOOA_POINTS[line[0]];
            const pB = KAOOA_POINTS[line[3]];
            return (
              <g key={i}>
                <line
                  x1={pA.x}
                  y1={pA.y + 1.5}
                  x2={pB.x}
                  y2={pB.y + 1.5}
                  stroke="#ffffff"
                  strokeOpacity={0.22}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                />
                <line
                  x1={pA.x}
                  y1={pA.y}
                  x2={pB.x}
                  y2={pB.y}
                  stroke={theme.boardLine}
                  strokeWidth={3.8}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {KAOOA_POINTS.map((pt) => {
            const cell = state.board[pt.id];
            const isSelected = selected === pt.id;
            const isHint = hintSet.has(pt.id);
            const isDest = destinationMoves.has(pt.id) || placementTargets.has(pt.id);

            return (
              <g
                key={pt.id}
                role="button"
                tabIndex={0}
                aria-label={`Star point ${pt.id + 1}: ${cell ?? 'empty'}`}
                onClick={() => handlePointClick(pt.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePointClick(pt.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <circle cx={pt.x} cy={pt.y} r={22} fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={12}
                  fill="url(#kaooa-socket)"
                  stroke={isSelected ? theme.hintGlow : theme.boardLine}
                  strokeWidth={isSelected ? 3 : 2}
                />

                {isHint && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isDest && !cell ? 8.5 : 17.5}
                    fill={isDest && !cell ? 'url(#kaooa-hint-orb)' : 'none'}
                    stroke={theme.hintGlow}
                    strokeWidth={2.5}
                    strokeDasharray={cell ? '4 2' : undefined}
                  />
                )}

                {cell === 'crows' && (
                  <Svg3DPiece
                    cx={pt.x}
                    cy={pt.y}
                    r={14}
                    side="p1"
                    motif="crow"
                    idPrefix="kaooa"
                    theme={theme}
                    selected={isSelected}
                    selectable={!disabled && selectableSources.has(pt.id)}
                    flipped={flipped}
                    view3d={view3d}
                  />
                )}

                {cell === 'vulture' && (
                  <Svg3DPiece
                    cx={pt.x}
                    cy={pt.y}
                    r={16}
                    side="p2"
                    motif="vulture"
                    idPrefix="kaooa"
                    theme={theme}
                    selected={isSelected}
                    selectable={!disabled && selectableSources.has(pt.id)}
                    flipped={flipped}
                    view3d={view3d}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
