'use client';

import {
  coordKey,
  getAshtaGeometry,
  PLAYER_PALETTE,
  type AshtaConfig,
  type TokenSkinKey,
  type UnifiedGameState,
} from '@desi-brain/race-engine';
import type { RaceThemePalette } from '@/lib/raceThemes';
import { TokenPiece } from './TokenPiece';

interface AshtaBoardSvgProps {
  state: UnifiedGameState;
  theme: RaceThemePalette;
  tokenSkin: TokenSkinKey;
  is3d?: boolean;
  onSelectToken: (tokenId: string) => void;
}

export function AshtaBoardSvg({ state, theme, tokenSkin, is3d = true, onSelectToken }: AshtaBoardSvgProps) {
  const cfg = state.config as AshtaConfig;
  const geom = getAshtaGeometry(cfg.boardSize);
  const selectableIds = new Set(state.legalMoves.map((m) => m.tokenId));
  const activePlayer = state.players[state.currentTurnIndex];

  const size = 560;
  const pad = 22;
  const cellSize = (size - pad * 2) / cfg.boardSize;

  const seatHomeKeyMap = new Map<string, string>();
  state.players.forEach((p) => {
    const startCoord = geom.pathsBySeat[p.seatIndex][0];
    seatHomeKeyMap.set(coordKey(startCoord), PLAYER_PALETTE[p.color].hex);
  });

  const tokenGroups = new Map<
    string,
    Array<{ id: string; color: (typeof state.players)[number]['color']; row: number; col: number }>
  >();

  state.players.forEach((player) => {
    const path = geom.pathsBySeat[player.seatIndex];
    player.tokens.forEach((tok) => {
      const coord = path[tok.progress];
      const key = coordKey(coord);
      const list = tokenGroups.get(key) ?? [];
      list.push({ id: tok.id, color: player.color, row: coord.row, col: coord.col });
      tokenGroups.set(key, list);
    });
  });

  const cells: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < cfg.boardSize; r++) {
    for (let c = 0; c < cfg.boardSize; c++) {
      cells.push({ row: r, col: c });
    }
  }

  // Subtle spiral guide path for the currently active player so new players easily follow the route
  const activePath = geom.pathsBySeat[activePlayer.seatIndex];
  const spiralPoints = activePath
    .map((c) => `${pad + c.col * cellSize + cellSize / 2},${pad + c.row * cellSize + cellSize / 2}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={`w-full max-w-[580px] aspect-square rounded-2xl select-none ${
        is3d ? 'board-3d-tilted' : 'board-3d-flat'
      }`}
      style={{ background: theme.boardBg, border: `7px solid ${theme.boardFrame}` }}
    >
      <defs>
        <linearGradient id="ashtaTileBevel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      {/* Inner Heritage Frame */}
      <rect
        x={10}
        y={10}
        width={size - 20}
        height={size - 20}
        rx={14}
        fill="none"
        stroke={theme.cellStroke}
        strokeWidth={1.5}
        opacity={0.45}
      />

      {cells.map(({ row, col }) => {
        const key = `${row},${col}`;
        const x = pad + col * cellSize;
        const y = pad + row * cellSize;
        const cx = x + cellSize / 2;
        const cy = y + cellSize / 2;
        const isSafe = geom.safeKeys.has(key);
        const isCenter =
          row === Math.floor(cfg.boardSize / 2) && col === Math.floor(cfg.boardSize / 2);
        const homeColor = seatHomeKeyMap.get(key);
        const fill =
          homeColor ??
          (isCenter
            ? '#FEF3C7'
            : isSafe
              ? theme.safeFill
              : (row + col) % 2 === 0
                ? theme.cellFill
                : theme.cellAlt);

        return (
          <g key={key}>
            <rect
              x={x}
              y={y}
              width={cellSize}
              height={cellSize}
              fill={fill}
              fillOpacity={homeColor ? 0.9 : 1}
              stroke={theme.cellStroke}
              strokeWidth={1.8}
            />
            <rect
              x={x + 1.5}
              y={y + 1.5}
              width={cellSize - 3}
              height={cellSize - 3}
              fill="url(#ashtaTileBevel)"
              style={{ pointerEvents: 'none' }}
            />
            {isSafe && !isCenter && (
              <g stroke={homeColor ? '#FFF8E7' : theme.cellStroke} strokeWidth={2.2} opacity={0.85}>
                <line x1={x + 10} y1={y + 10} x2={x + cellSize - 10} y2={y + cellSize - 10} />
                <line x1={x + cellSize - 10} y1={y + 10} x2={x + 10} y2={y + cellSize - 10} />
                <circle cx={cx} cy={cy} r={cellSize * 0.14} fill="none" strokeWidth={1.5} />
              </g>
            )}
            {isCenter && (
              <g>
                {/* 8-petal lotus / mandala crest for Moksha center */}
                {[0, 45, 90, 135].map((deg) => (
                  <ellipse
                    key={deg}
                    cx={cx}
                    cy={cy}
                    rx={cellSize * 0.34}
                    ry={cellSize * 0.14}
                    transform={`rotate(${deg} ${cx} ${cy})`}
                    fill="#F59E0B"
                    fillOpacity={0.28}
                    stroke="#B45309"
                    strokeWidth={1}
                  />
                ))}
                <circle cx={cx} cy={cy + 2.5} r={cellSize * 0.19} fill="rgba(0,0,0,0.28)" />
                <circle cx={cx} cy={cy} r={cellSize * 0.18} fill="#FEF3C7" stroke="#92400E" strokeWidth={1.8} />
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fontSize={cfg.boardSize === 5 ? 11 : 9}
                  fontWeight="900"
                  fill="#78350F"
                >
                  MOKSHA
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Active Player Spiral Guide Path */}
      <polyline
        points={spiralPoints}
        fill="none"
        stroke={PLAYER_PALETTE[activePlayer.color].hex}
        strokeWidth={2.2}
        strokeDasharray="5 6"
        opacity={0.35}
        style={{ pointerEvents: 'none' }}
      />

      {/* Legal Move Landing Preview */}
      {state.legalMoves.map((move) => {
        const destCoord = activePath[move.toProgress];
        if (!destCoord) return null;
        const cx = pad + destCoord.col * cellSize + cellSize / 2;
        const cy = pad + destCoord.row * cellSize + cellSize / 2;
        return (
          <circle
            key={`dest_${move.tokenId}`}
            cx={cx}
            cy={cy}
            r={cellSize * 0.28}
            fill={move.willCapture ? 'rgba(239,68,68,0.28)' : 'rgba(250,204,21,0.24)'}
            stroke={move.willCapture ? '#EF4444' : '#FACC15'}
            strokeWidth={2.6}
            strokeDasharray="4 3"
            style={{ pointerEvents: 'none' }}
          />
        );
      })}

      {/* Tokens */}
      {Array.from(tokenGroups.values()).map((group) =>
        group.map((t, idx) => {
          const cx = pad + t.col * cellSize + cellSize / 2;
          const cy = pad + t.row * cellSize + cellSize / 2;
          const angle = (idx / Math.max(1, group.length)) * Math.PI * 2;
          const spread = group.length > 1 ? cellSize * 0.18 : 0;
          return (
            <TokenPiece
              key={t.id}
              cx={cx + Math.cos(angle) * spread}
              cy={cy + Math.sin(angle) * spread}
              radius={group.length > 1 ? cellSize * 0.18 : cellSize * 0.25}
              color={t.color}
              skin={tokenSkin}
              isSelectable={selectableIds.has(t.id)}
              onClick={() => onSelectToken(t.id)}
            />
          );
        }),
      )}
    </svg>
  );
}
