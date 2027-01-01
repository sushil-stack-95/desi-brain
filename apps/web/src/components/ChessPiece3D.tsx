'use client';

import { useId } from 'react';

export type Piece3DType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';
export type Piece3DColor = 'w' | 'b' | 'red' | 'green' | 'yellow' | 'blue';

interface Palette3D {
  top: string;
  mid: string;
  dark: string;
  rim: string;
  stroke: string;
  base: string;
  detail: string;
}

const PALETTES: Record<Piece3DColor, Palette3D> = {
  w: {
    top: '#fffef8',
    mid: '#f0dfbe',
    dark: '#b7915c',
    rim: '#ffffff',
    stroke: '#6c4923',
    base: '#9b723f',
    detail: '#8a6030',
  },
  b: {
    top: '#60606b',
    mid: '#282830',
    dark: '#0f1014',
    rim: '#9ca3af',
    stroke: '#070709',
    base: '#17171c',
    detail: '#d6b46c',
  },
  red: {
    top: '#fca5a5',
    mid: '#dc2626',
    dark: '#7f1d1d',
    rim: '#fecaca',
    stroke: '#450a0a',
    base: '#6b1212',
    detail: '#fef3c7',
  },
  green: {
    top: '#6ee7b7',
    mid: '#059669',
    dark: '#064e3b',
    rim: '#a7f3d0',
    stroke: '#022c22',
    base: '#053e30',
    detail: '#ecfdf5',
  },
  yellow: {
    top: '#fef08a',
    mid: '#eab308',
    dark: '#854d0e',
    rim: '#fef9c3',
    stroke: '#422006',
    base: '#713f12',
    detail: '#451a03',
  },
  blue: {
    top: '#93c5fd',
    mid: '#2563eb',
    dark: '#1e3a8a',
    rim: '#bfdbfe',
    stroke: '#172554',
    base: '#172e6e',
    detail: '#eff6ff',
  },
};

function renderPieceSilhouette(type: Piece3DType, fill: string, stroke: string, detail: string) {
  switch (type) {
    case 'p':
      return (
        <g>
          {/* Head sphere */}
          <circle cx="32" cy="18.5" r="7.2" fill={fill} stroke={stroke} strokeWidth="1.6" />
          <ellipse cx="29.6" cy="16" rx="2.6" ry="1.8" fill="#ffffff" opacity="0.45" />
          {/* Collar ring */}
          <ellipse cx="32" cy="26.5" rx="6.5" ry="2.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          {/* Tapered body */}
          <path
            d="M27.2 27.5 C26.8 34, 24 41, 21 44.5 L43 44.5 C40 41, 37.2 34, 36.8 27.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M29.2 29 C28.6 34.5, 27 39.5, 25 43" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.35" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'r':
      return (
        <g>
          {/* Battlement crown */}
          <path
            d="M20.5 14 L24.5 14 L24.5 17.5 L29.2 17.5 L29.2 14 L34.8 14 L34.8 17.5 L39.5 17.5 L39.5 14 L43.5 14 L43.5 22 L40.5 24.8 L23.5 24.8 L20.5 22 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Tower shaft */}
          <path
            d="M24.2 24.8 L22.2 44.5 L41.8 44.5 L39.8 24.8 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Masonry accent lines */}
          <line x1="23.8" y1="32" x2="40.2" y2="32" stroke={detail} strokeOpacity="0.35" strokeWidth="1.2" />
          <line x1="23" y1="38.5" x2="41" y2="38.5" stroke={detail} strokeOpacity="0.35" strokeWidth="1.2" />
          <path d="M26.5 26.5 L25.2 42.5" stroke="#ffffff" strokeWidth="1.7" strokeOpacity="0.35" strokeLinecap="round" />
        </g>
      );
    case 'n':
      return (
        <g>
          {/* Sculpted horse head & arched mane */}
          <path
            d="M21 44.5 C21.5 36.5, 25 32.5, 28.5 29.5 C26.5 29, 23 30.2, 19.5 31.2 C16.8 31.8, 15.5 29.2, 16.5 26.8 L22.5 18.8 C22.5 16.5, 23.2 13.5, 25.5 12 C26.2 13.8, 27.6 15, 29.2 14.2 C30.6 12.2, 32 11.4, 33.4 11.8 C33.5 13.8, 34 15.2, 35.8 16 C42.8 19.2, 46.2 28.5, 42.5 44.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Mane ridges */}
          <path
            d="M36 18.5 C40.8 22.8, 42.5 31, 39.2 42.5"
            fill="none"
            stroke={detail}
            strokeOpacity="0.45"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Eye */}
          <circle cx="25.2" cy="21.5" r="1.4" fill={detail} />
          {/* Specular brow ridge */}
          <path d="M23.5 19.5 L20 25" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.4" strokeLinecap="round" />
        </g>
      );
    case 'b':
      return (
        <g>
          {/* Mitre finial ball */}
          <circle cx="32" cy="11.5" r="2.8" fill={fill} stroke={stroke} strokeWidth="1.4" />
          {/* Sculpted mitre dome */}
          <path
            d="M32 14.2 C25.2 18.8, 23.5 27.8, 27 33.5 L37 33.5 C40.5 27.8, 38.8 18.8, 32 14.2 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Diagonal mitre slit */}
          <path d="M29.2 20.5 L35.2 26.5" stroke={detail} strokeWidth="1.7" strokeLinecap="round" />
          {/* Collar + pedestal */}
          <ellipse cx="32" cy="34.5" rx="7.2" ry="2.2" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <path
            d="M26.5 35.8 L22.2 44.5 L41.8 44.5 L37.5 35.8 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path d="M28.2 19.5 C26.5 23, 26.5 27, 28 31.5" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'q':
      return (
        <g>
          {/* Crown pearls */}
          {[18, 24.5, 32, 39.5, 46].map((px, idx) => (
            <circle
              key={px}
              cx={px}
              cy={idx === 2 ? 11.5 : idx === 1 || idx === 3 ? 13 : 15.2}
              r="2.1"
              fill={fill}
              stroke={stroke}
              strokeWidth="1.3"
            />
          ))}
          {/* Coronet points */}
          <path
            d="M18.5 17 L23.5 28.5 L24.8 15 L29.5 27.5 L32 13.5 L34.5 27.5 L39.2 15 L40.5 28.5 L45.5 17 L41.2 44.5 L22.8 44.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Jeweled band */}
          <ellipse cx="32" cy="34.5" rx="9.2" ry="2.1" fill={detail} fillOpacity="0.35" stroke={stroke} strokeWidth="1.3" />
          <path d="M25.5 23 L25 41.5" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.35" strokeLinecap="round" />
        </g>
      );
    case 'k':
      return (
        <g>
          {/* Royal cross finial */}
          <path
            d="M30.2 7.5 L33.8 7.5 L33.8 10.5 L37 10.5 L37 13.8 L33.8 13.8 L33.8 17 L30.2 17 L30.2 13.8 L27 13.8 L27 10.5 L30.2 10.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Crown arches */}
          <path
            d="M20.5 21 C20.5 16.2, 26.8 15.5, 32 18.8 C37.2 15.5, 43.5 16.2, 43.5 21 L40.5 33.5 L23.5 33.5 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <ellipse cx="32" cy="34" rx="9.2" ry="2.2" fill={detail} fillOpacity="0.32" stroke={stroke} strokeWidth="1.3" />
          <path
            d="M24.5 35 L21.8 44.5 L42.2 44.5 L39.5 35 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path d="M23.8 21.5 L25.2 31.5" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.38" strokeLinecap="round" />
        </g>
      );
  }
}

export function ChessPiece3D({
  type,
  color,
  selected = false,
  interactive = false,
  view3d = true,
  compact = false,
}: {
  type: Piece3DType;
  color: Piece3DColor;
  selected?: boolean;
  interactive?: boolean;
  view3d?: boolean;
  compact?: boolean;
}) {
  const pal = PALETTES[color];
  const uid = useId();

  return (
    <div
      className={`pointer-events-none relative flex items-center justify-center transition-transform duration-200 ease-out ${
        compact ? 'h-7 w-7' : 'h-[88%] w-[88%]'
      } ${
        view3d
          ? selected
            ? 'piece-stand-3d-selected'
            : interactive
              ? 'piece-stand-3d-interactive'
              : 'piece-stand-3d'
          : selected
            ? '-translate-y-1.5 scale-110'
            : interactive
              ? 'group-hover:-translate-y-1 group-hover:scale-105'
              : ''
      }`}
    >
      <svg
        viewBox="0 0 64 60"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-body`} x1="15%" y1="10%" x2="88%" y2="92%">
            <stop offset="0%" stopColor={pal.top} />
            <stop offset="48%" stopColor={pal.mid} />
            <stop offset="100%" stopColor={pal.dark} />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={pal.dark} />
            <stop offset="35%" stopColor={pal.mid} />
            <stop offset="70%" stopColor={pal.rim} />
            <stop offset="100%" stopColor={pal.base} />
          </linearGradient>
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.52" />
            <stop offset="70%" stopColor="#000000" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground cast contact shadow */}
        {!compact && (
          <ellipse
            cx={selected ? 33.5 : 32.5}
            cy={selected ? 54.5 : 52.8}
            rx={selected ? 18.5 : 21}
            ry={selected ? 5.2 : 6.8}
            fill={`url(#${uid}-shadow)`}
          />
        )}

        {/* Selected radiant halo on board */}
        {selected && (
          <ellipse
            cx="32"
            cy="50.5"
            rx="22"
            ry="7.5"
            fill="none"
            stroke="#facc15"
            strokeWidth="2.4"
            opacity="0.92"
          />
        )}

        {/* 3D Turned Cylindrical Pedestal Skirt */}
        <path
          d="M15.5 46.5 L15.5 50.8 A16.5 5.4 0 0 0 48.5 50.8 L48.5 46.5 Z"
          fill={`url(#${uid}-rim)`}
          stroke={pal.stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Upper Pedestal Disk */}
        <ellipse
          cx="32"
          cy="46.5"
          rx="16.5"
          ry="5.2"
          fill={`url(#${uid}-body)`}
          stroke={pal.stroke}
          strokeWidth="1.5"
        />
        {/* Stepped inner collar */}
        <ellipse
          cx="32"
          cy="44.8"
          rx="13.2"
          ry="3.6"
          fill={pal.mid}
          stroke={pal.stroke}
          strokeWidth="1.2"
        />

        {/* Sculpted standing figurine */}
        {renderPieceSilhouette(type, `url(#${uid}-body)`, pal.stroke, pal.detail)}
      </svg>
    </div>
  );
}
