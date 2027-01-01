'use client';

import { useEffect, useState } from 'react';
import {
  getNavakankariValidMoves,
  NAVAKANKARI_TOPOLOGIES,
  type NavakankariMove,
  type NavakankariState,
} from '@desi-brain/game-engine';
import { Svg3DDefs, Svg3DPiece } from './Svg3DDefs';
import type { BoardTheme } from '@/lib/themes';

interface Props {
  state: NavakankariState;
  theme: BoardTheme;
  showHints: boolean;
  disabled?: boolean;
  flipped?: boolean;
  view3d?: boolean;
  onMove: (move: NavakankariMove) => void;
}

export function NavakankariBoard({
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

  const topo = NAVAKANKARI_TOPOLOGIES[state.config.variant];
  const validMoves = disabled ? [] : getNavakankariValidMoves(state);

  const placementTargets = new Set(validMoves.filter((m) => m.type === 'place').map((m) => m.to));
  const removalTargets = new Set(validMoves.filter((m) => m.type === 'remove').map((m) => m.target));
  const selectableSources = new Set(validMoves.filter((m) => m.type === 'move').map((m) => m.from));

  const destinationMoves = new Map<number, NavakankariMove>();
  if (selected !== null) {
    for (const m of validMoves) {
      if (m.type === 'move' && m.from === selected) destinationMoves.set(m.to, m);
    }
  }

  const handleClick = (idx: number) => {
    if (disabled || state.winner) return;
    if (state.phase === 'removing' && removalTargets.has(idx)) {
      onMove({ type: 'remove', target: idx });
      setSelected(null);
      return;
    }
    if (state.phase === 'placing' && placementTargets.has(idx)) {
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
    if (state.phase === 'removing') removalTargets.forEach((t) => hintSet.add(t));
    else if (state.phase === 'placing') placementTargets.forEach((p) => hintSet.add(p));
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
          aria-label="Navakankari board"
          className={`w-full max-w-[380px] rounded-2xl transition-transform duration-500 ${
            flipped ? 'rotate-180' : ''
          }`}
          style={{ backgroundColor: theme.boardSurface }}
        >
          <Svg3DDefs idPrefix="nava" theme={theme} />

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
            const isRemoval = removalTargets.has(pt.id);
            const isEmptyDest =
              (state.phase === 'placing' && placementTargets.has(pt.id)) ||
              destinationMoves.has(pt.id);

            return (
              <g
                key={pt.id}
                role="button"
                tabIndex={0}
                aria-label={`Intersection ${pt.id + 1}: ${cell ?? 'empty'}`}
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
                  r={8}
                  fill="url(#nava-socket)"
                  stroke={isSelected ? theme.hintGlow : theme.boardLine}
                  strokeWidth={1.8}
                />

                {isHint && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isEmptyDest ? 7.5 : 15.5}
                    fill={isEmptyDest ? 'url(#nava-hint-orb)' : 'none'}
                    stroke={isRemoval ? '#ef4444' : theme.hintGlow}
                    strokeWidth={2.5}
                  />
                )}

                {cell && (
                  <Svg3DPiece
                    cx={pt.x}
                    cy={pt.y}
                    r={12}
                    side={cell}
                    motif="orb"
                    idPrefix="nava"
                    theme={theme}
                    selected={isSelected}
                    selectable={!disabled && (selectableSources.has(pt.id) || isRemoval)}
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
