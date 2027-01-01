'use client';

import type { DiceRollResult } from '@desi-brain/race-engine';

interface LudoDieProps {
  value: number;
  isRolling?: boolean;
  isActive?: boolean;
  canRoll?: boolean;
  accentColor?: string;
  size?: number;
  lastRoll?: DiceRollResult | null;
  isKaudi?: boolean;
  onClick?: () => void;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [30, 24],
    [70, 24],
    [30, 50],
    [70, 50],
    [30, 76],
    [70, 76],
  ],
};

export function LudoDie({
  value,
  isRolling = false,
  isActive = false,
  canRoll = false,
  accentColor = '#D97706',
  size = 48,
  lastRoll,
  isKaudi = false,
  onClick,
}: LudoDieProps) {
  const clampedValue = Math.max(1, Math.min(6, value || 1));
  const pips = PIP_POSITIONS[clampedValue] ?? PIP_POSITIONS[1];

  if (isKaudi && lastRoll?.kind === 'kaudi_4' && lastRoll.shells) {
    return (
      <button
        type="button"
        disabled={!canRoll}
        onClick={onClick}
        className={`relative rounded-xl border-2 border-b-4 p-1.5 flex items-center justify-center bg-gradient-to-b from-amber-50 via-amber-100 to-amber-300 shadow-[0_6px_12px_rgba(0,0,0,0.45)] transition active:translate-y-0.5 active:scale-95 ${
          canRoll ? 'cursor-pointer ring-2 ring-amber-300 animate-pulse' : 'cursor-default'
        } ${isRolling ? 'dice-tumble' : ''}`}
        style={{
          width: size + 10,
          height: size,
          borderColor: isActive ? accentColor : '#B45309',
        }}
        title="Tap to toss 4 Kaudi shells"
      >
        <div className="grid grid-cols-2 gap-1">
          {lastRoll.shells.map((up, i) => (
            <span
              key={i}
              className={`w-3.5 h-4 rounded-full border shadow-inner flex items-center justify-center text-[8px] font-black ${
                up
                  ? 'bg-gradient-to-b from-white to-amber-100 border-amber-600 text-amber-950'
                  : 'bg-gradient-to-b from-amber-600 to-amber-950 border-amber-950 text-amber-100'
              }`}
            >
              {up ? 'I' : '•'}
            </span>
          ))}
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={!canRoll}
      onClick={onClick}
      aria-label={`Dice showing ${clampedValue}`}
      className={`relative rounded-xl transition-transform select-none ${
        canRoll ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-1 active:scale-95' : 'cursor-default'
      } ${isRolling ? 'dice-tumble' : ''}`}
      style={{
        width: size,
        height: size,
        filter: canRoll
          ? `drop-shadow(0 5px 8px rgba(0,0,0,0.55)) drop-shadow(0 0 8px ${accentColor})`
          : 'drop-shadow(0 4px 6px rgba(0,0,0,0.48))',
      }}
    >
      <svg viewBox="0 0 100 106" className="w-full h-full">
        <defs>
          <linearGradient id="dieSideGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B8A98E" />
            <stop offset="50%" stopColor="#D6C8AF" />
            <stop offset="100%" stopColor="#9C8D73" />
          </linearGradient>
          <linearGradient id="dieFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#F5EFE2" />
            <stop offset="100%" stopColor="#DFD3BC" />
          </linearGradient>
          <linearGradient id="dieInnerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF9" />
            <stop offset="100%" stopColor="#EAE0CD" />
          </linearGradient>
        </defs>

        {/* 3D Lower Cube Extrusion */}
        <rect
          x={5}
          y={11}
          width={90}
          height={91}
          rx={20}
          fill="url(#dieSideGrad)"
          stroke={isActive ? accentColor : '#786850'}
          strokeWidth={3}
        />

        {/* Top Cube Body */}
        <rect
          x={4}
          y={3}
          width={92}
          height={90}
          rx={20}
          fill="url(#dieFaceGrad)"
          stroke={isActive ? accentColor : '#9C8A70'}
          strokeWidth={isActive ? 5.5 : 3.5}
        />

        {/* Recessed bevel face */}
        <rect
          x={13}
          y={11}
          width={74}
          height={74}
          rx={15}
          fill="url(#dieInnerGrad)"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth={2}
        />

        {/* Classic 1-to-6 Recessed Pips */}
        {pips.map(([cx, cy], idx) => {
          const isOne = clampedValue === 1;
          const isSix = clampedValue === 6;
          return (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy + 1.4}
                r={isOne ? 13.5 : 9}
                fill="rgba(255,255,255,0.75)"
              />
              <circle
                cx={cx}
                cy={cy - 1}
                r={isOne ? 12.5 : 8.5}
                fill={isOne ? '#D92D20' : isSix ? '#B45309' : '#1E1B18'}
              />
              <circle
                cx={cx - 2.3}
                cy={cy - 3.2}
                r={isOne ? 3.2 : 2}
                fill="rgba(255,255,255,0.32)"
              />
            </g>
          );
        })}
      </svg>
    </button>
  );
}
