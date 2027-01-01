'use client';

import type { BoardThemeKey, TokenSkinKey } from '@desi-brain/race-engine';

export interface RacePlayerProgression {
  coins: number;
  wins: number;
  matchesPlayed: number;
  unlockedThemes: BoardThemeKey[];
  unlockedSkins: TokenSkinKey[];
  lastDailyClaimDate: string | null;
}

const STORAGE_KEY = 'desi_race_progression_v1';

export const THEME_COSTS: Record<BoardThemeKey, number> = {
  warm_wood: 0,
  terracotta: 0,
  rangoli_chalk: 0,
  minimalist_dark: 0,
  royal_brass: 250,
  neon_festival: 350,
};

export const SKIN_COSTS: Record<TokenSkinKey, number> = {
  kaudi: 0,
  lakdi_goti: 0,
  pittal_paase: 200,
  glass_marble: 250,
};

export const DEFAULT_RACE_PROGRESSION: RacePlayerProgression = {
  coins: 500,
  wins: 0,
  matchesPlayed: 0,
  unlockedThemes: ['warm_wood', 'terracotta', 'rangoli_chalk', 'minimalist_dark'],
  unlockedSkins: ['kaudi', 'lakdi_goti'],
  lastDailyClaimDate: null,
};

export function loadRaceProgression(): RacePlayerProgression {
  if (typeof window === 'undefined') return DEFAULT_RACE_PROGRESSION;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_RACE_PROGRESSION;
    const parsed = JSON.parse(raw) as Partial<RacePlayerProgression>;
    return {
      ...DEFAULT_RACE_PROGRESSION,
      ...parsed,
      unlockedThemes: Array.from(
        new Set([...DEFAULT_RACE_PROGRESSION.unlockedThemes, ...(parsed.unlockedThemes ?? [])]),
      ),
      unlockedSkins: Array.from(
        new Set([...DEFAULT_RACE_PROGRESSION.unlockedSkins, ...(parsed.unlockedSkins ?? [])]),
      ),
    };
  } catch {
    return DEFAULT_RACE_PROGRESSION;
  }
}

export function saveRaceProgression(next: RacePlayerProgression): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function canClaimDailyBonus(prog: RacePlayerProgression): boolean {
  return prog.lastDailyClaimDate !== getTodayKey();
}
