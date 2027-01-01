'use client';

import { useId } from 'react';
import { PLAYER_PALETTE, type PlayerColor, type TokenSkinKey } from '@desi-brain/race-engine';

interface TokenPieceProps {
  cx: number;
  cy: number;
  radius: number;
  color: PlayerColor;
  skin: TokenSkinKey;
  isSelectable: boolean;
  onClick?: () => void;
  badgeText?: string;
}

export function TokenPiece({
  cx,
  cy,
  radius,
  color,
  skin,
  isSelectable,
  onClick,
  badgeText,
}: TokenPieceProps) {
  const palette = PLAYER_PALETTE[color];
  const uid = useId().replace(/:/g, '');
  const liftY = isSelectable ? -4.5 : -2;

  return (
    <g
      transform={`translate(${cx}, ${cy})`}
      onClick={isSelectable ? onClick : undefined}
      style={{ cursor: isSelectable ? 'pointer' : 'default' }}
      className={isSelectable ? 'token-pulse' : undefined}
    >
      <defs>
        <radialGradient id={`g_${uid}`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="26%" stopColor={palette.hex} />
          <stop offset="100%" stopColor={palette.dark} />
        </radialGradient>
        <linearGradient id={`rim_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E5DFD3" />
          <stop offset="100%" stopColor="#ABA292" />
        </linearGradient>
      </defs>

      {isSelectable && (
        <>
          <ellipse
            cx={0}
            cy={radius * 0.45}
            rx={radius + 7}
            ry={(radius + 7) * 0.72}
            fill={palette.hex}
            fillOpacity={0.26}
          />
          <circle
            r={radius + 5}
            fill="none"
            stroke="#FFF7D6"
            strokeWidth={2.5}
            strokeDasharray="4 2"
          />
        </>
      )}

      {/* Ground cast shadow */}
      <ellipse
        cx={1.5}
        cy={radius * 0.56}
        rx={isSelectable ? radius * 0.92 : radius * 1.08}
        ry={isSelectable ? radius * 0.52 : radius * 0.68}
        fill="rgba(0,0,0,0.46)"
      />

      {skin === 'kaudi' ? (
        <g transform={`translate(0, ${liftY})`}>
          <ellipse
            cy={2}
            rx={radius * 1.04}
            ry={radius * 0.88}
            fill={palette.dark}
          />
          <ellipse
            rx={radius * 1.04}
            ry={radius * 0.86}
            fill={`url(#rim_${uid})`}
            stroke={palette.dark}
            strokeWidth={1.5}
          />
          <ellipse
            cy={-radius * 0.16}
            rx={radius * 0.82}
            ry={radius * 0.66}
            fill={`url(#g_${uid})`}
            stroke="#FFF7E6"
            strokeWidth={1.3}
          />
          <path
            d={`M ${-radius * 0.45} ${-radius * 0.16} Q 0 ${-radius * 0.36} ${radius * 0.45} ${-radius * 0.16}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeLinecap="round"
            opacity={0.92}
          />
        </g>
      ) : skin === 'pittal_paase' ? (
        <g transform={`translate(0, ${liftY})`}>
          <circle cy={2.4} r={radius * 1.03} fill="#422B05" />
          <circle r={radius * 1.03} fill="#D4AF37" stroke="#5E420C" strokeWidth={1.6} />
          <circle cy={-radius * 0.18} r={radius * 0.82} fill={`url(#g_${uid})`} stroke="#FEF08A" strokeWidth={1.4} />
          <circle cy={-radius * 0.28} r={radius * 0.28} fill="#FEF9C3" />
        </g>
      ) : skin === 'glass_marble' ? (
        <g transform={`translate(0, ${liftY})`}>
          <circle cy={2} r={radius * 1.01} fill={palette.dark} opacity={0.75} />
          <circle r={radius * 1.01} fill={`url(#g_${uid})`} stroke="rgba(255,255,255,0.88)" strokeWidth={1.6} />
          <ellipse
            cx={-radius * 0.32}
            cy={-radius * 0.35}
            rx={radius * 0.34}
            ry={radius * 0.18}
            transform="rotate(-32)"
            fill="rgba(255,255,255,0.86)"
          />
        </g>
      ) : (
        /* Sculpted 3D Ludo Pin Pawn */
        <g transform={`translate(0, ${liftY})`}>
          {/* 3D Base Extrusion Rim */}
          <ellipse
            cy={radius * 0.36}
            rx={radius * 0.98}
            ry={radius * 0.78}
            fill={palette.dark}
          />
          {/* White 3D collar base */}
          <ellipse
            cy={radius * 0.2}
            rx={radius * 0.98}
            ry={radius * 0.78}
            fill={`url(#rim_${uid})`}
            stroke={palette.dark}
            strokeWidth={1.3}
          />
          {/* Tapered 3D pin body */}
          <path
            d={`M ${-radius * 0.74} ${radius * 0.18} L ${-radius * 0.36} ${-radius * 0.58} A ${radius * 0.65} ${radius * 0.65} 0 1 1 ${radius * 0.36} ${-radius * 0.58} L ${radius * 0.74} ${radius * 0.18} Z`}
            fill={`url(#g_${uid})`}
            stroke="#FFFFFF"
            strokeWidth={1.3}
            strokeLinejoin="round"
          />
          {/* Top glossy jewel head */}
          <circle
            cy={-radius * 0.44}
            r={radius * 0.55}
            fill={`url(#g_${uid})`}
            stroke="#FFFFFF"
            strokeWidth={1.3}
          />
          {/* Specular shine dot */}
          <circle
            cx={-radius * 0.2}
            cy={-radius * 0.6}
            r={radius * 0.18}
            fill="#FFFFFF"
            opacity={0.9}
          />
        </g>
      )}

      {badgeText && (
        <text
          y={2}
          textAnchor="middle"
          fontSize={radius * 0.75}
          fontWeight="800"
          fill="#FFFFFF"
          style={{ pointerEvents: 'none', textShadow: '0 1px 2px rgba(0,0,0,0.85)' }}
        >
          {badgeText}
        </text>
      )}
    </g>
  );
}
