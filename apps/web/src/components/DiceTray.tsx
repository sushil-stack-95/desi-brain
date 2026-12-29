'use client';

import type { DiceRollResult, GameKey } from '@desi-race/game-engine';
import { Dices, Sparkles } from 'lucide-react';

interface DiceTrayProps {
  gameKey: GameKey;
  lastRoll: DiceRollResult | null;
  canRoll: boolean;
  activePlayerName: string;
  activeColorHex: string;
  isBotTurn: boolean;
  timerRemaining: number | null;
  onRoll: () => void;
}

export function DiceTray({
  gameKey,
  lastRoll,
  canRoll,
  activePlayerName,
  activeColorHex,
  isBotTurn,
  timerRemaining,
  onRoll,
}: DiceTrayProps) {
  return (
    <div className="w-full rounded-2xl border border-amber-200/15 bg-black/35 backdrop-blur-md p-3.5 flex items-center justify-between gap-3">
      {/* Turn info + Timer */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className="inline-block w-3 h-3 rounded-full shrink-0 ring-2 ring-white/50"
            style={{ backgroundColor: activeColorHex }}
          />
          <p className="text-sm font-semibold truncate text-amber-50">
            {activePlayerName} {isBotTurn ? '(Bot)' : ''}
          </p>
          {timerRemaining !== null && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 font-mono">
              {timerRemaining}s
            </span>
          )}
        </div>
        <p className="text-xs text-amber-100/70 mt-0.5">
          {isBotTurn
            ? 'Bot is thinking...'
            : canRoll
              ? gameKey === 'ashta'
                ? 'Tap to toss 4 Kaudi shells'
                : 'Tap to roll the dice'
              : 'Select a glowing goti to move'}
        </p>
      </div>

      {/* Last Roll Visual */}
      <div className="flex items-center gap-2.5 shrink-0">
        {lastRoll && (
          <div className="flex flex-col items-center px-2.5 py-1 rounded-xl bg-white/10 border border-white/10">
            {lastRoll.kind === 'kaudi_4' && lastRoll.shells ? (
              <div className="flex items-center gap-1">
                {lastRoll.shells.map((up, i) => (
                  <span
                    key={i}
                    title={up ? 'Mouth Up' : 'Shell Back'}
                    className={`w-4 h-5 rounded-full border flex items-center justify-center text-[9px] font-bold ${
                      up
                        ? 'bg-amber-100 border-amber-400 text-amber-950'
                        : 'bg-amber-900/80 border-amber-400/50 text-amber-200'
                    }`}
                  >
                    {up ? 'I' : '•'}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-lg font-extrabold text-amber-200 leading-none">
                {lastRoll.value}
              </span>
            )}
            <span className="text-[10px] text-amber-100/80 mt-0.5 flex items-center gap-0.5">
              {lastRoll.grantsExtraTurn && <Sparkles className="w-2.5 h-2.5 text-amber-300" />}
              {lastRoll.label}
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={!canRoll || isBotTurn}
          onClick={onRoll}
          className="px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg"
          style={{
            backgroundColor: canRoll && !isBotTurn ? activeColorHex : '#44403C',
            color: '#FFFFFF',
          }}
        >
          <Dices className="w-4 h-4" />
          <span>{gameKey === 'ashta' ? 'Toss Kaudi' : 'Roll'}</span>
        </button>
      </div>
    </div>
  );
}
