'use client';

import type { BoardTheme } from '@/lib/themes';

export function Svg3DDefs({ idPrefix, theme }: { idPrefix: string; theme: BoardTheme }) {
  return (
    <defs>
      <filter id={`${idPrefix}-shadow`} x="-35%" y="-35%" width="175%" height="195%">
        <feDropShadow dx="0.6" dy="4.2" stdDeviation="2.4" floodColor="#000000" floodOpacity="0.52" />
      </filter>

      <filter id={`${idPrefix}-shadow-lift`} x="-45%" y="-45%" width="190%" height="210%">
        <feDropShadow dx="1.2" dy="7.2" stdDeviation="3.4" floodColor="#000000" floodOpacity="0.58" />
      </filter>

      <radialGradient id={`${idPrefix}-socket`} cx="50%" cy="62%" r="60%">
        <stop offset="0%" stopColor={theme.nodeFill} stopOpacity="0.95" />
        <stop offset="70%" stopColor="#000000" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.48" />
      </radialGradient>

      <radialGradient id={`${idPrefix}-p1`} cx="32%" cy="25%" r="74%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
        <stop offset="35%" stopColor={theme.p1Color} stopOpacity="1" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.82" />
      </radialGradient>

      <radialGradient id={`${idPrefix}-p2`} cx="32%" cy="25%" r="74%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
        <stop offset="38%" stopColor={theme.p2Color} stopOpacity="1" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.72" />
      </radialGradient>

      <radialGradient id={`${idPrefix}-hint-orb`} cx="34%" cy="28%" r="70%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
        <stop offset="45%" stopColor={theme.hintGlow} stopOpacity="0.95" />
        <stop offset="100%" stopColor="#065f46" stopOpacity="0.95" />
      </radialGradient>
    </defs>
  );
}

export type TokenMotif = 'crow' | 'vulture' | 'goat' | 'tiger' | 'orb';

interface PieceProps {
  cx: number;
  cy: number;
  r: number;
  side: 'p1' | 'p2';
  label?: string;
  motif?: TokenMotif;
  idPrefix: string;
  theme: BoardTheme;
  selected?: boolean;
  selectable?: boolean;
  flipped?: boolean;
  view3d?: boolean;
}

function renderMotif(cx: number, cy: number, r: number, motif: TokenMotif, ink: string) {
  const s = r / 14;
  switch (motif) {
    case 'crow':
      return (
        <g transform={`translate(${cx}, ${cy}) scale(${s})`} fill={ink} stroke={ink} strokeWidth="0.6">
          {/* Stylized Crow head & wing silhouette */}
          <path d="M-6 2 C-5 -3, -1 -6.5, 3 -5.5 L7.5 -4.2 L4.2 -2.2 C5 1, 3 4.5, -1.5 5.5 L-5.5 6 Z" />
        </g>
      );
    case 'vulture':
      return (
        <g transform={`translate(${cx}, ${cy}) scale(${s})`} fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {/* Outstretched Baaz / Vulture wings + beak */}
          <path d="M-8 -1.5 Q-4 -6 0 -2 Q4 -6 8 -1.5" />
          <path d="M-5.5 2 L0 5.5 L5.5 2" />
          <circle cx="0" cy="-3.5" r="1.4" fill={ink} stroke="none" />
        </g>
      );
    case 'goat':
      return (
        <g transform={`translate(${cx}, ${cy}) scale(${s})`} fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Horned Bakri emblem */}
          <path d="M-4.5 -3 Q-6 -7 -2 -5.5" />
          <path d="M4.5 -3 Q6 -7 2 -5.5" />
          <path d="M-3.5 -2.5 L3.5 -2.5 L2.2 4.5 L0 6 L-2.2 4.5 Z" fill={ink} fillOpacity="0.9" />
        </g>
      );
    case 'tiger':
      return (
        <g transform={`translate(${cx}, ${cy}) scale(${s})`} fill="none" stroke={ink} strokeWidth="1.45" strokeLinecap="round">
          {/* Bagh / Tiger claw-striped crest */}
          <circle cx="0" cy="0.5" r="5.2" fill={ink} fillOpacity="0.18" />
          <path d="M-4 -4.5 L-2 -2.5 M4 -4.5 L2 -2.5" />
          <path d="M-3 -0.5 L3 -0.5 M-2.2 2.2 L2.2 2.2" />
        </g>
      );
    case 'orb':
      return (
        <circle cx={cx} cy={cy} r={r * 0.34} fill={ink} fillOpacity="0.28" stroke={ink} strokeOpacity="0.65" strokeWidth={1.1} />
      );
  }
}

export function Svg3DPiece({
  cx,
  cy,
  r,
  side,
  label,
  motif,
  idPrefix,
  theme,
  selected,
  selectable,
  flipped,
  view3d = true,
}: PieceProps) {
  const stroke = selected ? theme.hintGlow : side === 'p1' ? theme.p1Stroke : theme.p2Stroke;
  const baseColor = side === 'p1' ? theme.p1Color : theme.p2Color;
  const skirtDepth = view3d ? 4.4 : 2.2;
  const liftY = selected ? (view3d ? -6.2 : -3) : view3d ? -2.2 : 0;

  return (
    <g
      className={`transition-transform duration-150 ${selectable ? 'hover:-translate-y-1' : ''} ${
        flipped ? 'rotate-180' : ''
      }`}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
      filter={`url(#${idPrefix}-${selected ? 'shadow-lift' : 'shadow'})`}
    >
      {/* Ground contact shadow beneath lifted 3D token */}
      {view3d && (
        <ellipse
          cx={cx + 0.6}
          cy={cy + skirtDepth + 1.4}
          rx={selected ? r * 0.96 : r * 1.04}
          ry={selected ? r * 0.62 : r * 0.72}
          fill="#000000"
          opacity={selected ? 0.38 : 0.28}
        />
      )}

      {/* Selected glowing ring */}
      {selected && (
        <circle
          cx={cx}
          cy={cy + liftY}
          r={r + 3.4}
          fill="none"
          stroke="#facc15"
          strokeWidth={2.4}
          opacity={0.95}
        />
      )}

      {/* 3D extruded cylindrical body/skirt */}
      <path
        d={`M ${cx - r} ${cy + liftY} L ${cx - r} ${cy + liftY + skirtDepth} A ${r} ${r * 0.72} 0 0 0 ${cx + r} ${cy + liftY + skirtDepth} L ${cx + r} ${cy + liftY} Z`}
        fill={baseColor}
      />
      <path
        d={`M ${cx - r} ${cy + liftY} L ${cx - r} ${cy + liftY + skirtDepth} A ${r} ${r * 0.72} 0 0 0 ${cx + r} ${cy + liftY + skirtDepth} L ${cx + r} ${cy + liftY} Z`}
        fill="#000000"
        opacity={0.38}
      />

      {/* Main 3D sculpted dome/coin top face */}
      <circle
        cx={cx}
        cy={cy + liftY}
        r={r}
        fill={baseColor}
        stroke={stroke}
        strokeWidth={selected ? 2.6 : 1.9}
      />
      <circle cx={cx} cy={cy + liftY} r={r - 0.5} fill={`url(#${idPrefix}-${side})`} opacity={0.78} />

      {/* Inner beveled collar */}
      <circle
        cx={cx}
        cy={cy + liftY}
        r={r * 0.74}
        fill="none"
        stroke={stroke}
        strokeOpacity={0.38}
        strokeWidth={1.1}
      />

      {/* Specular glossy highlight */}
      <ellipse
        cx={cx - r * 0.28}
        cy={cy + liftY - r * 0.36}
        rx={r * 0.36}
        ry={r * 0.17}
        fill="#ffffff"
        opacity={0.38}
      />

      {motif ? (
        renderMotif(cx, cy + liftY, r, motif, side === 'p1' ? theme.p1Stroke : theme.p2Stroke)
      ) : label ? (
        <text
          x={cx}
          y={cy + liftY + r * 0.34}
          textAnchor="middle"
          fontSize={r * 0.92}
          fontWeight="800"
          fill={side === 'p1' ? theme.p1Stroke : theme.p2Stroke}
        >
          {label}
        </text>
      ) : null}
    </g>
  );
}
