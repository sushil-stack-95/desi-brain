'use client';

import {
  PLAYER_PALETTE,
  type DiceRollResult,
  type GameKey,
  type PlayerState,
} from '@desi-brain/race-engine';
import { Bot, User } from 'lucide-react';
import { LudoDie } from './LudoDie';

interface CornerPlayerPodProps {
  player: PlayerState;
  isTurn: boolean;
  canRoll: boolean;
  isRolling: boolean;
  diceValue: number;
  lastRoll: DiceRollResult | null;
  gameKey: GameKey;
  timerRemaining: number | null;
  align: 'left' | 'right';
  onRoll: () => void;
}

export function CornerPlayerPod({
  player,
  isTurn,
  canRoll,
  isRolling,
  diceValue,
  lastRoll,
  gameKey,
  timerRemaining,
  align,
  onRoll,
}: CornerPlayerPodProps) {
  const palette = PLAYER_PALETTE[player.color];
  const homeDone = player.tokens.filter((t) => t.finished).length;
  const isRight = align === 'right';

  return (
    <div
      className={`flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 transition-all ${
        isRight ? 'flex-row-reverse text-right' : 'flex-row text-left'
      } ${
        isTurn
          ? 'bg-black/75 shadow-lg scale-[1.03]'
          : 'bg-black/35 border-white/10 opacity-80'
      }`}
      style={{
        borderColor: isTurn ? palette.hex : undefined,
        boxShadow: isTurn ? `0 0 16px ${palette.hex}55` : undefined,
      }}
    >
      {/* Interactive Corner Dice */}
      <div className="relative shrink-0">
        <LudoDie
          value={isTurn ? diceValue : 6}
          isRolling={isTurn && isRolling}
          isActive={isTurn}
          canRoll={isTurn && canRoll && !player.isBot}
          accentColor={palette.hex}
          size={44}
          lastRoll={isTurn ? lastRoll : null}
          isKaudi={gameKey === 'ashta'}
          onClick={onRoll}
        />
        {isTurn && canRoll && !player.isBot && (
          <span
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase tracking-tight text-white shadow"
            style={{ backgroundColor: palette.hex }}
          >
            Roll
          </span>
        )}
      </div>

      {/* Player Meta */}
      <div className="min-w-0 flex-1 max-w-[115px]">
        <div className={`flex items-center gap-1 ${isRight ? 'justify-end' : 'justify-start'}`}>
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: palette.hex }}
          />
          <span className="text-xs font-extrabold truncate text-amber-50">{player.name}</span>
          {player.isBot ? (
            <Bot className="w-3 h-3 text-amber-300 shrink-0" />
          ) : (
            <User className="w-3 h-3 text-emerald-300 shrink-0" />
          )}
        </div>

        <div className={`flex items-center gap-1.5 mt-0.5 text-[10px] text-amber-100/75 ${isRight ? 'justify-end' : 'justify-start'}`}>
          <span>
            {player.finishedRank ? `Rank #${player.finishedRank}` : `${homeDone}/${player.tokens.length} Home`}
          </span>
          {isTurn && lastRoll && gameKey === 'ashta' && (
            <span className="px-1.5 rounded bg-emerald-500/25 text-emerald-200 font-bold">
              +{lastRoll.value}
            </span>
          )}
          {isTurn && timerRemaining !== null && (
            <span className="px-1.5 rounded bg-amber-500/25 text-amber-200 font-mono font-bold">
              {timerRemaining}s
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
