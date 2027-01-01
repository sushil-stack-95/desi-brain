import type { BoardThemeKey, TokenSkinKey } from '@desi-brain/race-engine';

export interface RaceThemePalette {
  key: BoardThemeKey;
  name: string;
  tagline: string;
  appBg: string;
  surfaceBg: string;
  boardFrame: string;
  boardBg: string;
  cellFill: string;
  cellAlt: string;
  cellStroke: string;
  safeFill: string;
  textPrimary: string;
  accent: string;
}

export const RACE_BOARD_THEMES: Record<BoardThemeKey, RaceThemePalette> = {
  warm_wood: {
    key: 'warm_wood',
    name: 'Warm Wood',
    tagline: 'Sheesham & Sagwan heritage grain',
    appBg: 'linear-gradient(160deg, #24140B 0%, #3A2214 55%, #1A0E07 100%)',
    surfaceBg: 'rgba(56, 33, 19, 0.88)',
    boardFrame: '#5A3219',
    boardBg: '#F4E3C1',
    cellFill: '#FBF2DE',
    cellAlt: '#EED6AA',
    cellStroke: '#B58954',
    safeFill: '#F5D07A',
    textPrimary: '#3A2110',
    accent: '#D97706',
  },
  terracotta: {
    key: 'terracotta',
    name: 'Terracotta / Mitti',
    tagline: 'Earthy Geru & Sun-baked Clay',
    appBg: 'linear-gradient(160deg, #2B130D 0%, #4E2417 55%, #210E09 100%)',
    surfaceBg: 'rgba(72, 33, 22, 0.88)',
    boardFrame: '#8E3E26',
    boardBg: '#F3DDD1',
    cellFill: '#FBECE4',
    cellAlt: '#E7C5B3',
    cellStroke: '#B46A4D',
    safeFill: '#F0AE78',
    textPrimary: '#4A1F14',
    accent: '#EA580C',
  },
  rangoli_chalk: {
    key: 'rangoli_chalk',
    name: 'Rangoli Chalk',
    tagline: 'Aangan slate & hand-drawn kolam',
    appBg: 'linear-gradient(160deg, #161820 0%, #242938 60%, #101218 100%)',
    surfaceBg: 'rgba(34, 39, 54, 0.90)',
    boardFrame: '#3E465E',
    boardBg: '#232836',
    cellFill: '#2C3344',
    cellAlt: '#343C50',
    cellStroke: '#D9DFEE',
    safeFill: '#4C3D26',
    textPrimary: '#F8FAFC',
    accent: '#F59E0B',
  },
  royal_brass: {
    key: 'royal_brass',
    name: 'Royal Brass',
    tagline: 'Pittal inlay & Rajwadi velvet',
    appBg: 'linear-gradient(160deg, #1E1324 0%, #341D3D 55%, #140B18 100%)',
    surfaceBg: 'rgba(46, 25, 54, 0.90)',
    boardFrame: '#B88928',
    boardBg: '#291731',
    cellFill: '#351F3E',
    cellAlt: '#43284F',
    cellStroke: '#D8AD49',
    safeFill: '#5C4321',
    textPrimary: '#FDF4D7',
    accent: '#EAB308',
  },
  minimalist_dark: {
    key: 'minimalist_dark',
    name: 'Minimalist Dark',
    tagline: 'OLED night comfort',
    appBg: 'linear-gradient(160deg, #09090B 0%, #18181B 60%, #09090B 100%)',
    surfaceBg: 'rgba(24, 24, 27, 0.92)',
    boardFrame: '#27272A',
    boardBg: '#121215',
    cellFill: '#1C1C21',
    cellAlt: '#24242B',
    cellStroke: '#3F3F46',
    safeFill: '#2F2A1E',
    textPrimary: '#F4F4F5',
    accent: '#38BDF8',
  },
  neon_festival: {
    key: 'neon_festival',
    name: 'Neon Festival',
    tagline: 'Diwali mela glow',
    appBg: 'linear-gradient(160deg, #13072E 0%, #261052 55%, #0C041E 100%)',
    surfaceBg: 'rgba(35, 14, 77, 0.88)',
    boardFrame: '#EC4899',
    boardBg: '#190A38',
    cellFill: '#24114E',
    cellAlt: '#2F1663',
    cellStroke: '#A855F7',
    safeFill: '#4A1D6B',
    textPrimary: '#FDF2F8',
    accent: '#F43F5E',
  },
};

export const TOKEN_SKINS: Record<TokenSkinKey, { name: string; desc: string }> = {
  lakdi_goti: { name: '3D Ludo Pin', desc: 'Latest glossy 3D Ludo pawn' },
  kaudi: { name: 'Kaudi Shell', desc: 'Polished 3D cowrie shell' },
  pittal_paase: { name: 'Pittal Crown', desc: 'Brass-rimmed royal disc' },
  glass_marble: { name: 'Kancha Marble', desc: 'Glossy swirled glass bead' },
};
