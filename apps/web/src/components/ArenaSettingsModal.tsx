'use client';

import type {
  BoardThemeKey,
  LanguageCode,
  TokenSkinKey,
} from '@desi-brain/race-engine';
import {
  Globe,
  Palette,
  RefreshCw,
  Settings2,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { RacePlayerProgression } from '@/lib/raceProgression';
import { RACE_BOARD_THEMES, TOKEN_SKINS } from '@/lib/raceThemes';

interface ArenaSettingsModalProps {
  open: boolean;
  onClose: () => void;
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  themeKey: BoardThemeKey;
  onSelectTheme: (key: BoardThemeKey) => void;
  tokenSkin: TokenSkinKey;
  onSelectSkin: (key: TokenSkinKey) => void;
  progression: RacePlayerProgression;
  is3dView: boolean;
  onToggle3d: () => void;
  autoMoveSingle: boolean;
  onToggleAutoMove: () => void;
  fullStage: boolean;
  onToggleFullStage: () => void;
  sfxOn: boolean;
  onToggleSfx: () => void;
  hapticsOn: boolean;
  onToggleHaptics: () => void;
  onOpenGameSetup: () => void;
  onRestartMatch: () => void;
}

export function ArenaSettingsModal({
  open,
  onClose,
  lang,
  onChangeLang,
  themeKey,
  onSelectTheme,
  tokenSkin,
  onSelectSkin,
  progression,
  is3dView,
  onToggle3d,
  autoMoveSingle,
  onToggleAutoMove,
  fullStage,
  onToggleFullStage,
  sfxOn,
  onToggleSfx,
  hapticsOn,
  onToggleHaptics,
  onOpenGameSetup,
  onRestartMatch,
}: ArenaSettingsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-amber-400/35 bg-[#23140B] p-4 sm:p-5 space-y-4 shadow-2xl text-amber-50">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-extrabold">Game Settings &amp; Preferences</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Gameplay & Display Switches */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggle3d}
            className={`p-2.5 rounded-xl border text-xs font-bold text-left ${
              is3dView
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-white/10 bg-black/30 text-amber-100/75'
            }`}
          >
            3D Tabletop: {is3dView ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleFullStage}
            className={`p-2.5 rounded-xl border text-xs font-bold text-left ${
              fullStage
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-white/10 bg-black/30 text-amber-100/75'
            }`}
          >
            Full Mode Focus: {fullStage ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleAutoMove}
            className={`p-2.5 rounded-xl border text-xs font-bold text-left ${
              autoMoveSingle
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-white/10 bg-black/30 text-amber-100/75'
            }`}
          >
            Auto-Move Single: {autoMoveSingle ? 'ON' : 'OFF'}
          </button>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onToggleSfx}
              className={`flex-1 p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 ${
                sfxOn
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-black/30 text-zinc-400'
              }`}
            >
              {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>SFX</span>
            </button>
            <button
              type="button"
              onClick={onToggleHaptics}
              className={`flex-1 p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 ${
                hapticsOn
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-black/30 text-zinc-400'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Vib</span>
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-amber-200/80 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            Regional Language
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              { id: 'hinglish', label: 'Hinglish' },
              { id: 'hi', label: 'हिन्दी' },
              { id: 'en', label: 'English' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeLang(item.id)}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  lang === item.id
                    ? 'border-amber-400 bg-amber-500 text-amber-950'
                    : 'border-white/10 bg-black/30'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Board Theme Switcher */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-amber-200/80 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            Board Theme
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {Object.values(RACE_BOARD_THEMES).map((t) => {
              const unlocked = progression.unlockedThemes.includes(t.key);
              return (
                <button
                  key={t.key}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectTheme(t.key)}
                  className={`px-2.5 py-2 rounded-xl border text-left text-xs font-semibold flex items-center justify-between ${
                    themeKey === t.key
                      ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                      : unlocked
                        ? 'border-white/10 bg-black/30 hover:bg-black/45'
                        : 'border-white/5 bg-black/15 opacity-40 cursor-not-allowed'
                  }`}
                >
                  <span className="truncate">{t.name}</span>
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/40"
                    style={{ backgroundColor: t.boardBg }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Goti / Token Skin Switcher */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-amber-200/80">Goti Style</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.entries(TOKEN_SKINS) as Array<[TokenSkinKey, { name: string; desc: string }]>).map(
              ([key, meta]) => {
                const unlocked = progression.unlockedSkins.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectSkin(key)}
                    className={`px-2.5 py-2 rounded-xl border text-left text-xs font-semibold ${
                      tokenSkin === key
                        ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                        : unlocked
                          ? 'border-white/10 bg-black/30'
                          : 'border-white/5 bg-black/15 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    {meta.name}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Match Actions */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGameSetup();
            }}
            className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-amber-950 font-extrabold text-xs flex items-center justify-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Change Game / Rules</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRestartMatch();
            }}
            className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Restart Match</span>
          </button>
        </div>
      </div>
    </div>
  );
}
