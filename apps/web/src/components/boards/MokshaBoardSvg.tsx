'use client';

import {
  getMokshaBoard,
  type MokshaConfig,
  type TokenSkinKey,
  type UnifiedGameState,
} from '@desi-brain/race-engine';
import type { RaceThemePalette } from '@/lib/raceThemes';
import { TokenPiece } from './TokenPiece';

interface MokshaBoardSvgProps {
  state: UnifiedGameState;
  theme: RaceThemePalette;
  tokenSkin: TokenSkinKey;
  is3d?: boolean;
  onSelectToken: (tokenId: string) => void;
}

interface SnakePalette {
  body: string;
  belly: string;
  spot: string;
  stroke: string;
}

const SNAKE_PALETTES: SnakePalette[] = [
  { body: '#15803D', belly: '#86EFAC', spot: '#052E16', stroke: '#14532D' }, // Emerald Nag
  { body: '#DC2626', belly: '#FCA5A5', spot: '#7F1D1D', stroke: '#450A0A' }, // Coral Cobra
  { body: '#D97706', belly: '#FDE68A', spot: '#78350F', stroke: '#451A03' }, // Golden Viper
  { body: '#7C3AED', belly: '#DDD6FE', spot: '#4C1D95', stroke: '#2E1065' }, // Jamuni Krait
  { body: '#0F766E', belly: '#99F6E4', spot: '#134E4A', stroke: '#042F2E' }, // Morpankh Python
];

function buildSnakeGeometry(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  flipSign: number,
) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const waves = len > 240 ? 3 : 2;
  const amplitude = Math.min(26, Math.max(12, len * 0.13)) * flipSign;
  const steps = 28;

  const spine: Array<{ x: number; y: number; w: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const envelope = Math.sin(t * Math.PI);
    const offset = Math.sin(t * Math.PI * waves) * amplitude * envelope;
    const x = p1.x + dx * t + nx * offset;
    const y = p1.y + dy * t + ny * offset;
    // Taper from plump body near head down to sharp tail tip
    const w = i === 0 ? 7.5 : Math.max(1.1, (1 - Math.pow(t, 1.35)) * 10.5);
    spine.push({ x, y, w });
  }

  const leftEdge: string[] = [];
  const rightEdge: string[] = [];
  for (let i = 0; i < spine.length; i++) {
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(spine.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.hypot(tx, ty) || 1;
    const lnx = -ty / tLen;
    const lny = tx / tLen;
    const pt = spine[i];
    leftEdge.push(`${(pt.x + lnx * pt.w).toFixed(1)},${(pt.y + lny * pt.w).toFixed(1)}`);
    rightEdge.unshift(`${(pt.x - lnx * pt.w).toFixed(1)},${(pt.y - lny * pt.w).toFixed(1)}`);
  }

  const bodyPath = `M ${leftEdge.join(' L ')} L ${rightEdge.join(' L ')} Z`;
  const spinePath = `M ${spine.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')}`;

  // Head orientation faces away from neck (opposite initial spine tangent)
  const neck = spine[2];
  const headAngleDeg = (Math.atan2(p1.y - neck.y, p1.x - neck.x) * 180) / Math.PI;

  const spots = spine.filter((_, idx) => idx >= 3 && idx <= steps - 4 && idx % 3 === 0);

  return { bodyPath, spinePath, headAngleDeg, spots };
}

export function MokshaBoardSvg({ state, theme, tokenSkin, is3d = true, onSelectToken }: MokshaBoardSvgProps) {
  const cfg = state.config as MokshaConfig;
  const board = getMokshaBoard(cfg.boardMode);
  const selectableIds = new Set(state.legalMoves.map((m) => m.tokenId));

  const width = 600;
  const cellW = width / board.cols;
  const cellH = board.rows === 5 ? 68 : 60;
  const height = board.rows * cellH;

  const getSquareCenter = (sq: number): { x: number; y: number } => {
    if (sq <= 0) return { x: 24, y: height - 18 };
    const zeroBased = sq - 1;
    const rowFromBottom = Math.floor(zeroBased / board.cols);
    const colInRow = zeroBased % board.cols;
    const col = rowFromBottom % 2 === 0 ? colInRow : board.cols - 1 - colInRow;
    const row = board.rows - 1 - rowFromBottom;
    return {
      x: col * cellW + cellW / 2,
      y: row * cellH + cellH / 2,
    };
  };

  const tokenGroups = new Map<
    number,
    Array<{ id: string; color: (typeof state.players)[number]['color'] }>
  >();

  state.players.forEach((player) => {
    player.tokens.forEach((tok) => {
      const list = tokenGroups.get(tok.progress) ?? [];
      list.push({ id: tok.id, color: player.color });
      tokenGroups.set(tok.progress, list);
    });
  });

  const squares = Array.from({ length: board.targetSquare }, (_, i) => i + 1);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full max-w-[600px] rounded-2xl select-none ${
        is3d ? 'board-3d-tilted' : 'board-3d-flat'
      }`}
      style={{ background: theme.boardBg, border: `7px solid ${theme.boardFrame}` }}
    >
      <defs>
        <linearGradient id="mokshaTileBevel" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      {/* Grid Squares */}
      {squares.map((sq) => {
        const { x, y } = getSquareCenter(sq);
        const rx = x - cellW / 2;
        const ry = y - cellH / 2;
        const hasLadder = Boolean(board.ladders[sq]);
        const hasSnake = Boolean(board.snakes[sq]);
        const fill =
          sq === board.targetSquare
            ? theme.safeFill
            : hasLadder
              ? '#DCFCE7'
              : hasSnake
                ? '#FEE2E2'
                : sq % 2 === 0
                  ? theme.cellFill
                  : theme.cellAlt;

        const textColor = hasLadder ? '#14532D' : hasSnake ? '#7F1D1D' : theme.textPrimary;

        return (
          <g key={sq}>
            <rect
              x={rx}
              y={ry}
              width={cellW}
              height={cellH}
              fill={sq === board.targetSquare ? '#FEF3C7' : fill}
              stroke={theme.cellStroke}
              strokeWidth={1}
            />
            <rect
              x={rx + 0.8}
              y={ry + 0.8}
              width={cellW - 1.6}
              height={cellH - 1.6}
              fill="url(#mokshaTileBevel)"
              style={{ pointerEvents: 'none' }}
            />
            <text
              x={rx + 5}
              y={ry + 14}
              fontSize={11}
              fontWeight="700"
              fill={sq === board.targetSquare ? '#78350F' : textColor}
              opacity={0.88}
            >
              {sq}
            </text>
            {sq === 1 && (
              <text x={x} y={y + 12} textAnchor="middle" fontSize={10} fontWeight="800" fill={theme.textPrimary} opacity={0.55}>
                START
              </text>
            )}
            {sq === board.targetSquare && (
              <text x={x} y={y + 12} textAnchor="middle" fontSize={20}>
                👑
              </text>
            )}
          </g>
        );
      })}

      {/* Wooden / Bamboo Ladders */}
      {Object.entries(board.ladders).map(([fromStr, to]) => {
        const from = Number(fromStr);
        const p1 = getSquareCenter(from);
        const p2 = getSquareCenter(to);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 8;
        const ny = (dx / len) * 8;
        const rungCount = Math.max(4, Math.floor(len / 26));

        return (
          <g key={`lad_${from}`} opacity={0.9}>
            {/* Shadow */}
            <line
              x1={p1.x + nx + 2}
              y1={p1.y + ny + 3}
              x2={p2.x + nx + 2}
              y2={p2.y + ny + 3}
              stroke="rgba(0,0,0,0.28)"
              strokeWidth={5}
              strokeLinecap="round"
            />
            <line
              x1={p1.x - nx + 2}
              y1={p1.y - ny + 3}
              x2={p2.x - nx + 2}
              y2={p2.y - ny + 3}
              stroke="rgba(0,0,0,0.28)"
              strokeWidth={5}
              strokeLinecap="round"
            />
            {/* Rungs */}
            {Array.from({ length: rungCount }, (_, idx) => {
              const t = (idx + 1) / (rungCount + 1);
              const mx = p1.x + dx * t;
              const my = p1.y + dy * t;
              return (
                <line
                  key={idx}
                  x1={mx + nx}
                  y1={my + ny}
                  x2={mx - nx}
                  y2={my - ny}
                  stroke="#F59E0B"
                  strokeWidth={3.2}
                  strokeLinecap="round"
                />
              );
            })}
            {/* Side Rails */}
            <line
              x1={p1.x + nx}
              y1={p1.y + ny}
              x2={p2.x + nx}
              y2={p2.y + ny}
              stroke="#92400E"
              strokeWidth={4.5}
              strokeLinecap="round"
            />
            <line
              x1={p1.x - nx}
              y1={p1.y - ny}
              x2={p2.x - nx}
              y2={p2.y - ny}
              stroke="#92400E"
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Realistic S-Curved Snakes with Heads, Eyes & Forked Tongues */}
      {Object.entries(board.snakes).map(([fromStr, to], idx) => {
        const from = Number(fromStr);
        const p1 = getSquareCenter(from);
        const p2 = getSquareCenter(to);
        const palette = SNAKE_PALETTES[idx % SNAKE_PALETTES.length];
        const { bodyPath, spinePath, headAngleDeg, spots } = buildSnakeGeometry(
          p1,
          p2,
          idx % 2 === 0 ? 1 : -1,
        );

        return (
          <g key={`snk_${from}`}>
            {/* Drop Shadow */}
            <path
              d={bodyPath}
              transform="translate(2.5, 3.5)"
              fill="rgba(0,0,0,0.32)"
            />

            {/* Main Tapered Snake Body */}
            <path
              d={bodyPath}
              fill={palette.body}
              stroke={palette.stroke}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />

            {/* Glossy 3D Dorsal Sheen along Snake Spine */}
            <path
              d={spinePath}
              fill="none"
              stroke={palette.belly}
              strokeWidth={4.2}
              strokeLinecap="round"
              opacity={0.55}
            />
            <path
              d={spinePath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={1.3}
              strokeLinecap="round"
              opacity={0.42}
            />

            {/* Scale Pattern Spots along Spine */}
            {spots.map((s, sIdx) => (
              <ellipse
                key={sIdx}
                cx={s.x}
                cy={s.y}
                rx={Math.max(1.5, s.w * 0.42)}
                ry={Math.max(1.2, s.w * 0.3)}
                fill={palette.spot}
                opacity={0.68}
              />
            ))}

            {/* Expressive Snake Head + Forked Tongue at 'from' Square */}
            <g transform={`translate(${p1.x}, ${p1.y}) rotate(${headAngleDeg})`}>
              {/* Forked Red Tongue */}
              <path
                d="M 11 0 L 18 0 M 18 0 L 22 -3.5 M 18 0 L 22 3.5"
                fill="none"
                stroke="#EF4444"
                strokeWidth={1.8}
                strokeLinecap="round"
              />
              {/* Cobra/Viper Head Shape */}
              <path
                d="M -9 -8 C -2 -12, 9 -8, 13 0 C 9 8, -2 12, -9 8 C -11 4, -11 -4, -9 -8 Z"
                fill={palette.body}
                stroke={palette.stroke}
                strokeWidth={1.6}
              />
              {/* Yellow Eyes + Slit Pupils */}
              <circle cx={2.5} cy={-4.6} r={3.1} fill="#FEF08A" stroke={palette.stroke} strokeWidth={0.8} />
              <circle cx={2.5} cy={4.6} r={3.1} fill="#FEF08A" stroke={palette.stroke} strokeWidth={0.8} />
              <ellipse cx={3.2} cy={-4.6} rx={1.1} ry={2.1} fill="#09090B" />
              <ellipse cx={3.2} cy={4.6} rx={1.1} ry={2.1} fill="#09090B" />
              {/* Nostril dots */}
              <circle cx={9.5} cy={-1.8} r={0.8} fill={palette.stroke} />
              <circle cx={9.5} cy={1.8} r={0.8} fill={palette.stroke} />
            </g>
          </g>
        );
      })}

      {/* Legal Move Landing Preview */}
      {state.legalMoves.map((move) => {
        const pt = getSquareCenter(move.toProgress);
        return (
          <circle
            key={`dest_${move.tokenId}`}
            cx={pt.x}
            cy={pt.y}
            r={16}
            fill={move.specialEvent === 'snake' ? 'rgba(239,68,68,0.28)' : 'rgba(16,185,129,0.25)'}
            stroke={move.specialEvent === 'snake' ? '#EF4444' : '#10B981'}
            strokeWidth={2.5}
            strokeDasharray="4 3"
            style={{ pointerEvents: 'none' }}
          />
        );
      })}

      {/* Tokens */}
      {Array.from(tokenGroups.entries()).map(([sq, group]) => {
        const base = getSquareCenter(sq);
        return group.map((t, idx) => {
          const angle = (idx / Math.max(1, group.length)) * Math.PI * 2;
          const spread = group.length > 1 ? 10 : 0;
          return (
            <TokenPiece
              key={t.id}
              cx={base.x + Math.cos(angle) * spread}
              cy={base.y + Math.sin(angle) * spread}
              radius={group.length > 1 ? 10 : 12.5}
              color={t.color}
              skin={tokenSkin}
              isSelectable={selectableIds.has(t.id)}
              onClick={() => onSelectToken(t.id)}
            />
          );
        });
      })}
    </svg>
  );
}
