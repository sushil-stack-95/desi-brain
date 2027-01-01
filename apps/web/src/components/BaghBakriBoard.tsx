'use client';

import { useEffect, useState } from 'react';
import {
  BAGH_BAKRI_TOPOLOGIES,
  getBaghBakriValidMoves,
  type BaghBakriMove,
  type BaghBakriState,
} from '@desi-brain/game-engine';
import { Svg3DDefs, Svg3DPiece } from './Svg3DDefs';
import type { BoardTheme } from '@/lib/themes';

interface Props {
  state: BaghBakriState;
  theme: BoardTheme;
  showHints: boolean;
  disabled?: boolean;
  flipped?: boolean;
  view3d?: boolean;
  onMove: (move: BaghBakriMove) => void;
}

export function BaghBakriBoard({
  state,
  theme,
  showHints,
  disabled,
  flipped,
  view3d = true,
  onMove,
}: Props) {
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    setSelected(null);
  }, [state]);

  const topo = BAGH_BAKRI_TOPOLOGIES[state.config.variant];
  const validMoves = disabled ? [] : getBaghBakriValidMoves(state);

  const placementTargets = new Set(validMoves.filter((m) => m.type === 'place').map((m) => m.to));
  const selectableSources = new Set(
    validMoves.filter((m) => m.type === 'move' || m.type === 'capture').map((m) => (m as { from: number }).from),
  );

  const destinationMoves = new Map<number, BaghBakriMove>();
  if (selected !== null) {
    for (const m of validMoves) {
      if ((m.type === 'move' || m.type === 'capture') && m.from === selected) {
        destinationMoves.set(m.to, m);
      }
    }
  }

  const handleClick = (idx: number) => {
    if (disabled || state.winner) return;
    if (placementTargets.has(idx)) {
      onMove({ type: 'place', to: idx });
      setSelected(null);
      return;
    }
    const dest = destinationMoves.get(idx);
    if (dest) {
      onMove(dest);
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
          viewBox="0 0 320 260"
          role="img"
          aria-label="Bagh-Bakri board"
          className={`w-full max-w-[400px] rounded-2xl transition-transform duration-500 ${
            flipped ? 'rotate-180' : ''
          }`}
          style={{ backgroundColor: theme.boardSurface }}
        >
          <Svg3DDefs idPrefix="bagh" theme={theme} />

          {topo.edges.map(([a, b], i) => {
            const pA = topo.points[a];
            const pB = topo.points[b];
            return (
              <g key={i}>
                <line
                  x1={pA.x}
                  y1={pA.y + 1.2}
                  x2={pB.x}
                  y2={pB.y + 1.2}
                  stroke="#ffffff"
                  strokeOpacity={0.2}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <line
                  x1={pA.x}
                  y1={pA.y}
                  x2={pB.x}
                  y2={pB.y}
                  stroke={theme.boardLine}
                  strokeWidth={3.2}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {topo.points.map((pt) => {
            const cell = state.board[pt.id];
            const isSelected = selected === pt.id;
            const isHint = hintSet.has(pt.id);
            const destMove = destinationMoves.get(pt.id);
            const isCaptureDest = destMove?.type === 'capture';
            const isEmptyDest = placementTargets.has(pt.id) || Boolean(destMove);

            return (
              <g
                key={pt.id}
                role="button"
                tabIndex={0}
                aria-label={`Point ${pt.id + 1}: ${cell ?? 'empty'}`}
                onClick={() => handleClick(pt.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleClick(pt.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <circle cx={pt.x} cy={pt.y} r={18} fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={8.5}
                  fill="url(#bagh-socket)"
                  stroke={isSelected ? theme.hintGlow : theme.boardLine}
                  strokeWidth={2}
                />

                {isHint && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isEmptyDest ? 7.5 : 16}
                    fill={isEmptyDest ? (isCaptureDest ? '#ef4444' : 'url(#bagh-hint-orb)') : 'none'}
                    fillOpacity={isEmptyDest ? 0.85 : 0}
                    stroke={isCaptureDest ? '#ef4444' : theme.hintGlow}
                    strokeWidth={2.5}
                  />
                )}

                {cell === 'goat' && (
                  <Svg3DPiece
                    cx={pt.x}
                    cy={pt.y}
                    r={11.5}
                    side="p1"
                    motif="goat"
                    idPrefix="bagh"
                    theme={theme}
                    selected={isSelected}
                    selectable={!disabled && selectableSources.has(pt.id)}
                    flipped={flipped}
                    view3d={view3d}
                  />
                )}

                {cell === 'tiger' && (
                  <Svg3DPiece
                    cx={pt.x}
                    cy={pt.y}
                    r={14}
                    side="p2"
                    motif="tiger"
                    idPrefix="bagh"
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
