'use client';

import {
  getLudoGeometry,
  getLudoOuterIndex,
  PLAYER_PALETTE,
  type LudoConfig,
  type TokenSkinKey,
  type UnifiedGameState,
} from '@desi-brain/race-engine';
import type { RaceThemePalette } from '@/lib/raceThemes';
import { TokenPiece } from './TokenPiece';

interface LudoBoardSvgProps {
  state: UnifiedGameState;
  theme: RaceThemePalette;
  tokenSkin: TokenSkinKey;
  is3d?: boolean;
  onSelectToken: (tokenId: string) => void;
}

interface Point {
  x: number;
  y: number;
}

const FOUR_ARM_OUTER: Array<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

const FOUR_ARM_HOME_LANES: Array<Array<[number, number]>> = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
];

const FOUR_ARM_YARD_CENTERS: Array<Array<[number, number]>> = [
  [[1.8, 1.8], [1.8, 3.8], [3.8, 1.8], [3.8, 3.8]], // Arm 0 (Top-Left)
  [[1.8, 10.8], [1.8, 12.8], [3.8, 10.8], [3.8, 12.8]], // Arm 1 (Top-Right)
  [[10.8, 10.8], [10.8, 12.8], [12.8, 10.8], [12.8, 12.8]], // Arm 2 (Bottom-Right)
  [[10.8, 1.8], [10.8, 3.8], [12.8, 1.8], [12.8, 3.8]], // Arm 3 (Bottom-Left)
];

function getSixArmPoint(arm: number, lane: -1 | 0 | 1, step: number): Point {
  // Center = (300,300), arm 0 points left (PI) and proceeds clockwise (+60 deg each)
  const theta = Math.PI + (arm * Math.PI) / 3;
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);
  // Clockwise perp (+90 deg in SVG)
  const px = -uy;
  const py = ux;

  const r = 82 + (step - 1) * 29;
  const laneOffset = lane * 22;
  return {
    x: 300 + ux * r + px * laneOffset,
    y: 300 + uy * r + py * laneOffset,
  };
}

function buildSixArmOuterPoints(): Point[] {
  const pts: Point[] = [];
  for (let arm = 0; arm < 6; arm++) {
    // 5 cells moving inward on clockwise side (lane = +1, steps 6,5,4,3,2)
    for (let s = 6; s >= 2; s--) {
      pts.push(getSixArmPoint(arm, 1, s));
    }
    const nextArm = (arm + 1) % 6;
    // 6 cells moving outward on next arm's ccw side (lane = -1, steps 2..7)
    for (let s = 2; s <= 7; s++) {
      pts.push(getSixArmPoint(nextArm, -1, s));
    }
    // Tip cell (lane = 0, step = 7) and corner cell (lane = +1, step = 7)
    pts.push(getSixArmPoint(nextArm, 0, 7));
    pts.push(getSixArmPoint(nextArm, 1, 7));
  }
  return pts;
}

export function LudoBoardSvg({ state, theme, tokenSkin, is3d = true, onSelectToken }: LudoBoardSvgProps) {
  const cfg = state.config as LudoConfig;
  const geom = getLudoGeometry(cfg.playerCount, cfg.safeZonesEnabled);
  const selectableIds = new Set(state.legalMoves.map((m) => m.tokenId));

  if (geom.armCount === 6) {
    return (
      <SixArmLudoBoard
        state={state}
        theme={theme}
        tokenSkin={tokenSkin}
        is3d={is3d}
        selectableIds={selectableIds}
        onSelectToken={onSelectToken}
      />
    );
  }

  // 4-Arm Classic 15x15 Board (600x600 viewBox => cell = 40)
  const cell = 40;
  const centerOf = (r: number, c: number): Point => ({
    x: c * cell + cell / 2,
    y: r * cell + cell / 2,
  });

  const armColors = new Map<number, string>();
  state.players.forEach((p) => {
    const arm = geom.seatArmMap[p.seatIndex];
    armColors.set(arm, PLAYER_PALETTE[p.color].hex);
  });

  const tokensByCoordKey = new Map<
    string,
    Array<{ id: string; color: (typeof state.players)[number]['color']; x: number; y: number }>
  >();

  state.players.forEach((player) => {
    const arm = geom.seatArmMap[player.seatIndex];
    player.tokens.forEach((tok) => {
      let pt: Point;
      let key: string;
      if (tok.progress === -1) {
        const [yr, yc] = FOUR_ARM_YARD_CENTERS[arm][tok.index];
        pt = { x: yc * cell + cell / 2, y: yr * cell + cell / 2 };
        key = `yard_${tok.id}`;
      } else if (tok.progress <= geom.lastOuterProgress) {
        const outerIdx = getLudoOuterIndex(arm, tok.progress, geom)!;
        const [r, c] = FOUR_ARM_OUTER[outerIdx];
        pt = centerOf(r, c);
        key = `outer_${outerIdx}`;
      } else if (tok.progress < geom.homeProgress) {
        const laneStep = tok.progress - geom.lastOuterProgress - 1;
        const [r, c] = FOUR_ARM_HOME_LANES[arm][laneStep];
        pt = centerOf(r, c);
        key = `home_${arm}_${laneStep}`;
      } else {
        const homeOffsets: Point[] = [
          { x: 274, y: 300 },
          { x: 300, y: 274 },
          { x: 326, y: 300 },
          { x: 300, y: 326 },
        ];
        pt = homeOffsets[arm];
        key = `finish_${arm}`;
      }

      const bucket = tokensByCoordKey.get(key) ?? [];
      bucket.push({ id: tok.id, color: player.color, x: pt.x, y: pt.y });
      tokensByCoordKey.set(key, bucket);
    });
  });

  return (
    <svg
      viewBox="0 0 600 600"
      className={`w-full max-w-[600px] aspect-square rounded-2xl select-none ${
        is3d ? 'board-3d-tilted' : 'board-3d-flat'
      }`}
      style={{ background: theme.boardBg, border: `7px solid ${theme.boardFrame}` }}
    >
      <defs>
        <linearGradient id="ludoBevel" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      {/* 4 Corner Yards */}
      {[
        { arm: 0, x: 0, y: 0 },
        { arm: 1, x: 360, y: 0 },
        { arm: 2, x: 360, y: 360 },
        { arm: 3, x: 0, y: 360 },
      ].map(({ arm, x, y }) => {
        const fill = armColors.get(arm) ?? theme.cellAlt;
        return (
          <g key={arm}>
            <rect x={x} y={y} width={240} height={240} fill={fill} stroke={theme.cellStroke} strokeWidth={2} />
            <rect
              x={x + 28}
              y={y + 28}
              width={184}
              height={184}
              rx={24}
              fill="rgba(0,0,0,0.12)"
            />
            <rect
              x={x + 30}
              y={y + 26}
              width={180}
              height={180}
              rx={22}
              fill={theme.cellFill}
              stroke={theme.cellStroke}
              strokeWidth={2}
            />
            {FOUR_ARM_YARD_CENTERS[arm].map(([yr, yc], i) => (
              <g key={i}>
                <circle
                  cx={yc * cell + cell / 2}
                  cy={yr * cell + cell / 2}
                  r={20}
                  fill={fill}
                  fillOpacity={0.18}
                  stroke={fill}
                  strokeWidth={2.5}
                />
                <circle
                  cx={yc * cell + cell / 2}
                  cy={yr * cell + cell / 2}
                  r={13}
                  fill={fill}
                  fillOpacity={0.12}
                />
              </g>
            ))}
          </g>
        );
      })}

      {/* 52 Outer Cells */}
      {FOUR_ARM_OUTER.map(([r, c], idx) => {
        const isStartArm = idx % 13 === 0 ? idx / 13 : null;
        const isSafe = geom.safeOuterIndices.has(idx);
        const startColor = isStartArm !== null ? armColors.get(isStartArm) : undefined;
        const fill = startColor ?? (isSafe ? theme.safeFill : theme.cellFill);

        // Middle tip cell entering each arm's home lane
        const homeEntryMap: Record<number, { arm: number; rot: number }> = {
          50: { arm: 0, rot: 0 },
          11: { arm: 1, rot: 90 },
          24: { arm: 2, rot: 180 },
          37: { arm: 3, rot: 270 },
        };
        const homeEntry = homeEntryMap[idx];

        return (
          <g key={idx}>
            <rect
              x={c * cell}
              y={r * cell}
              width={cell}
              height={cell}
              fill={fill}
              stroke={theme.cellStroke}
              strokeWidth={1.2}
            />
            <rect
              x={c * cell + 1}
              y={r * cell + 1}
              width={cell - 2}
              height={cell - 2}
              fill="url(#ludoBevel)"
              style={{ pointerEvents: 'none' }}
            />
            {isSafe && (
              <text
                x={c * cell + 20}
                y={r * cell + 26}
                textAnchor="middle"
                fontSize={17}
                fill={startColor ? '#FFF' : theme.textPrimary}
                opacity={0.85}
              >
                ★
              </text>
            )}
            {homeEntry && armColors.has(homeEntry.arm) && (
              <g
                transform={`translate(${c * cell + 20}, ${r * cell + 20}) rotate(${homeEntry.rot})`}
                opacity={0.75}
              >
                <path
                  d="M -6 -5 L 6 0 L -6 5 Z"
                  fill={armColors.get(homeEntry.arm)}
                />
              </g>
            )}
          </g>
        );
      })}

      {/* 4 Home Lanes */}
      {FOUR_ARM_HOME_LANES.map((lane, arm) =>
        lane.map(([r, c], stepIdx) => (
          <g key={`${arm}_${stepIdx}`}>
            <rect
              x={c * cell}
              y={r * cell}
              width={cell}
              height={cell}
              fill={armColors.get(arm) ?? theme.cellAlt}
              fillOpacity={0.9}
              stroke={theme.cellStroke}
              strokeWidth={1.2}
            />
            <rect
              x={c * cell + 1}
              y={r * cell + 1}
              width={cell - 2}
              height={cell - 2}
              fill="url(#ludoBevel)"
              style={{ pointerEvents: 'none' }}
            />
          </g>
        )),
      )}

      {/* Center Home 3D Pyramid Triangles + Golden Crest */}
      <g>
        <polygon points="240,240 300,300 240,360" fill={armColors.get(0) ?? theme.cellAlt} stroke={theme.cellStroke} strokeWidth={1.5} />
        <polygon points="240,240 360,240 300,300" fill={armColors.get(1) ?? theme.cellAlt} stroke={theme.cellStroke} strokeWidth={1.5} />
        <polygon points="360,240 360,360 300,300" fill={armColors.get(2) ?? theme.cellAlt} stroke={theme.cellStroke} strokeWidth={1.5} />
        <polygon points="240,360 300,300 360,360" fill={armColors.get(3) ?? theme.cellAlt} stroke={theme.cellStroke} strokeWidth={1.5} />
        {/* Light & shadow overlays for 3D pyramid illusion */}
        <polygon points="240,240 360,240 300,300" fill="#FFFFFF" fillOpacity={0.16} />
        <polygon points="240,360 300,300 360,360" fill="#000000" fillOpacity={0.18} />
        <circle cx={300} cy={302.5} r={20} fill="rgba(0,0,0,0.32)" />
        <circle cx={300} cy={300} r={19.5} fill="#FEF3C7" stroke="#B45309" strokeWidth={2.5} />
        <text x={300} y={305} textAnchor="middle" fontSize={16}>
          👑
        </text>
      </g>

      {/* Legal Destination Preview Rings */}
      {state.legalMoves.map((move) => {
        const activePlayer = state.players[state.currentTurnIndex];
        const arm = geom.seatArmMap[activePlayer.seatIndex];
        let pt: Point | null = null;
        if (move.toProgress <= geom.lastOuterProgress) {
          const outerIdx = getLudoOuterIndex(arm, move.toProgress, geom)!;
          const [r, c] = FOUR_ARM_OUTER[outerIdx];
          pt = centerOf(r, c);
        } else if (move.toProgress < geom.homeProgress) {
          const laneStep = move.toProgress - geom.lastOuterProgress - 1;
          const [r, c] = FOUR_ARM_HOME_LANES[arm][laneStep];
          pt = centerOf(r, c);
        } else {
          pt = { x: 300, y: 300 };
        }
        if (!pt) return null;
        return (
          <g key={`dest_${move.tokenId}`} style={{ pointerEvents: 'none' }}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={15}
              fill={move.willCapture ? 'rgba(239,68,68,0.28)' : 'rgba(250,204,21,0.22)'}
              stroke={move.willCapture ? '#EF4444' : '#FACC15'}
              strokeWidth={2.5}
              strokeDasharray="4 3"
            />
          </g>
        );
      })}

      {/* Tokens with overlap fan-out */}
      {Array.from(tokensByCoordKey.values()).map((group) =>
        group.map((t, idx) => {
          const offsetAngle = (idx / Math.max(1, group.length)) * Math.PI * 2;
          const spread = group.length > 1 ? 8 : 0;
          return (
            <TokenPiece
              key={t.id}
              cx={t.x + Math.cos(offsetAngle) * spread}
              cy={t.y + Math.sin(offsetAngle) * spread}
              radius={group.length > 1 ? 11 : 13.5}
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

function SixArmLudoBoard({
  state,
  theme,
  tokenSkin,
  is3d,
  selectableIds,
  onSelectToken,
}: {
  state: UnifiedGameState;
  theme: RaceThemePalette;
  tokenSkin: TokenSkinKey;
  is3d: boolean;
  selectableIds: Set<string>;
  onSelectToken: (tokenId: string) => void;
}) {
  const cfg = state.config as LudoConfig;
  const geom = getLudoGeometry(cfg.playerCount, cfg.safeZonesEnabled);
  const outerPoints = buildSixArmOuterPoints();

  const armColors = new Map<number, string>();
  state.players.forEach((p) => {
    armColors.set(geom.seatArmMap[p.seatIndex], PLAYER_PALETTE[p.color].hex);
  });

  const getYardPoint = (arm: number, tokenIdx: number): Point => {
    const baseAngle = Math.PI + (arm * Math.PI) / 3 + Math.PI / 6;
    const baseR = 212;
    const cx = 300 + Math.cos(baseAngle) * baseR;
    const cy = 300 + Math.sin(baseAngle) * baseR;
    const offsets = [
      [-14, -14],
      [14, -14],
      [-14, 14],
      [14, 14],
    ];
    const [dx, dy] = offsets[tokenIdx % 4];
    return { x: cx + dx, y: cy + dy };
  };

  const tokenGroups = new Map<
    string,
    Array<{ id: string; color: (typeof state.players)[number]['color']; x: number; y: number }>
  >();

  state.players.forEach((player) => {
    const arm = geom.seatArmMap[player.seatIndex];
    player.tokens.forEach((tok) => {
      let pt: Point;
      let key: string;
      if (tok.progress === -1) {
        pt = getYardPoint(arm, tok.index);
        key = `yard_${tok.id}`;
      } else if (tok.progress <= geom.lastOuterProgress) {
        const outerIdx = getLudoOuterIndex(arm, tok.progress, geom)!;
        pt = outerPoints[outerIdx];
        key = `outer_${outerIdx}`;
      } else if (tok.progress < geom.homeProgress) {
        const stepOffset = tok.progress - geom.lastOuterProgress; // 1..5 -> step 6..2
        pt = getSixArmPoint(arm, 0, 7 - stepOffset);
        key = `home_${arm}_${stepOffset}`;
      } else {
        const theta = Math.PI + (arm * Math.PI) / 3;
        pt = { x: 300 + Math.cos(theta) * 28, y: 300 + Math.sin(theta) * 28 };
        key = `finish_${arm}`;
      }
      const list = tokenGroups.get(key) ?? [];
      list.push({ id: tok.id, color: player.color, x: pt.x, y: pt.y });
      tokenGroups.set(key, list);
    });
  });

  return (
    <svg
      viewBox="0 0 600 600"
      className={`w-full max-w-[600px] aspect-square rounded-2xl select-none ${
        is3d ? 'board-3d-tilted' : 'board-3d-flat'
      }`}
      style={{ background: theme.boardBg, border: `7px solid ${theme.boardFrame}` }}
    >
      {/* 6 Yard Hubs */}
      {[0, 1, 2, 3, 4, 5].map((arm) => {
        const baseAngle = Math.PI + (arm * Math.PI) / 3 + Math.PI / 6;
        const cx = 300 + Math.cos(baseAngle) * 212;
        const cy = 300 + Math.sin(baseAngle) * 212;
        const fill = armColors.get(arm) ?? theme.cellAlt;
        return (
          <g key={`yard_${arm}`}>
            <circle
              cx={cx}
              cy={cy}
              r={46}
              fill={fill}
              fillOpacity={0.22}
              stroke={fill}
              strokeWidth={3}
            />
          </g>
        );
      })}

      {/* 78 Outer Hex Track Cells */}
      {outerPoints.map((pt, idx) => {
        const startArm = idx % 13 === 0 ? idx / 13 : null;
        const isSafe = geom.safeOuterIndices.has(idx);
        const startColor = startArm !== null ? armColors.get(startArm) : undefined;
        const fill = startColor ?? (isSafe ? theme.safeFill : theme.cellFill);

        return (
          <g key={`outer_${idx}`}>
            <circle cx={pt.x} cy={pt.y + 2} r={11.5} fill="rgba(0,0,0,0.25)" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={11.5}
              fill={fill}
              stroke={theme.cellStroke}
              strokeWidth={1.3}
            />
            {isSafe && (
              <text
                x={pt.x}
                y={pt.y + 4}
                textAnchor="middle"
                fontSize={11}
                fill={startColor ? '#FFF' : theme.textPrimary}
              >
                ★
              </text>
            )}
          </g>
        );
      })}

      {/* 6 Home Lanes */}
      {[0, 1, 2, 3, 4, 5].map((arm) =>
        [6, 5, 4, 3, 2].map((step) => {
          const pt = getSixArmPoint(arm, 0, step);
          return (
            <circle
              key={`lane_${arm}_${step}`}
              cx={pt.x}
              cy={pt.y}
              r={11.5}
              fill={armColors.get(arm) ?? theme.cellAlt}
              stroke={theme.cellStroke}
              strokeWidth={1.3}
            />
          );
        }),
      )}

      {/* Center Hexagon */}
      <polygon
        points={[0, 1, 2, 3, 4, 5]
          .map((i) => {
            const a = (i * Math.PI) / 3;
            return `${300 + Math.cos(a) * 52},${300 + Math.sin(a) * 52}`;
          })
          .join(' ')}
        fill={theme.safeFill}
        stroke={theme.boardFrame}
        strokeWidth={3}
      />
      <text
        x={300}
        y={305}
        textAnchor="middle"
        fontSize={13}
        fontWeight="700"
        fill={theme.textPrimary}
      >
        HOME
      </text>

      {/* Tokens */}
      {Array.from(tokenGroups.values()).map((group) =>
        group.map((t, idx) => {
          const angle = (idx / Math.max(1, group.length)) * Math.PI * 2;
          const spread = group.length > 1 ? 6.5 : 0;
          return (
            <TokenPiece
              key={t.id}
              cx={t.x + Math.cos(angle) * spread}
              cy={t.y + Math.sin(angle) * spread}
              radius={group.length > 1 ? 9.5 : 11.5}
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
