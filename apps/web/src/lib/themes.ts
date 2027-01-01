export type ThemeId = 'wooden' | 'brass' | 'marble' | 'terracotta' | 'dark';

export interface BoardTheme {
  id: ThemeId;
  label: string;
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  boardSurface: string;
  boardLine: string;
  nodeFill: string;
  chessLight: string;
  chessDark: string;
  p1Color: string;
  p1Stroke: string;
  p2Color: string;
  p2Stroke: string;
  accent: string;
  hintGlow: string;
}

export const BOARD_THEMES: Record<ThemeId, BoardTheme> = {
  wooden: {
    id: 'wooden',
    label: 'Teak Wood',
    pageBg: 'bg-[#f6efe4] text-[#2b1d12]',
    cardBg: 'bg-[#fffaf2]',
    cardBorder: 'border-[#dcc7aa]',
    textPrimary: 'text-[#2b1d12]',
    textMuted: 'text-[#74563c]',
    boardSurface: '#e9d3b4',
    boardLine: '#6e4526',
    nodeFill: '#d3b286',
    chessLight: '#f0d9b5',
    chessDark: '#b58863',
    p1Color: '#231710',
    p1Stroke: '#f4d9a6',
    p2Color: '#c94c24',
    p2Stroke: '#fff2e0',
    accent: 'bg-[#9b441b] text-white hover:bg-[#823612]',
    hintGlow: '#16a34a',
  },
  brass: {
    id: 'brass',
    label: 'Royal Brass',
    pageBg: 'bg-[#17130d] text-[#f8ead0]',
    cardBg: 'bg-[#221b12]',
    cardBorder: 'border-[#614a23]',
    textPrimary: 'text-[#f8ead0]',
    textMuted: 'text-[#cbb58a]',
    boardSurface: '#2b2216',
    boardLine: '#d4a648',
    nodeFill: '#3b2f1e',
    chessLight: '#e5cd99',
    chessDark: '#876329',
    p1Color: '#f6d67a',
    p1Stroke: '#4c340b',
    p2Color: '#b91c1c',
    p2Stroke: '#fde8c8',
    accent: 'bg-[#d4a648] text-[#1c150b] hover:bg-[#e1b75d]',
    hintGlow: '#4ade80',
  },
  marble: {
    id: 'marble',
    label: 'Marble Slate',
    pageBg: 'bg-[#eef2f5] text-[#17212b]',
    cardBg: 'bg-white',
    cardBorder: 'border-[#cfd9e3]',
    textPrimary: 'text-[#17212b]',
    textMuted: 'text-[#52657a]',
    boardSurface: '#dde5ed',
    boardLine: '#384b5e',
    nodeFill: '#c5d2df',
    chessLight: '#f1f5f9',
    chessDark: '#64748b',
    p1Color: '#1e293b',
    p1Stroke: '#f8fafc',
    p2Color: '#0284c7',
    p2Stroke: '#ffffff',
    accent: 'bg-[#1e3a5f] text-white hover:bg-[#172d4a]',
    hintGlow: '#059669',
  },
  terracotta: {
    id: 'terracotta',
    label: 'Terracotta',
    pageBg: 'bg-[#fbf1ec] text-[#3a1912]',
    cardBg: 'bg-[#fff8f4]',
    cardBorder: 'border-[#e6bfb2]',
    textPrimary: 'text-[#3a1912]',
    textMuted: 'text-[#87493c]',
    boardSurface: '#efc8b8',
    boardLine: '#843421',
    nodeFill: '#dfaa95',
    chessLight: '#f7dfd5',
    chessDark: '#b45a41',
    p1Color: '#3f1d14',
    p1Stroke: '#ffe8de',
    p2Color: '#0f766e',
    p2Stroke: '#f0fdfa',
    accent: 'bg-[#b4432a] text-white hover:bg-[#993620]',
    hintGlow: '#15803d',
  },
  dark: {
    id: 'dark',
    label: 'Minimal Dark',
    pageBg: 'bg-[#0b0d12] text-[#e5e7eb]',
    cardBg: 'bg-[#131722]',
    cardBorder: 'border-[#252c3f]',
    textPrimary: 'text-[#f3f4f6]',
    textMuted: 'text-[#9ca3af]',
    boardSurface: '#181e2c',
    boardLine: '#5a6b8c',
    nodeFill: '#242d42',
    chessLight: '#475569',
    chessDark: '#1e293b',
    p1Color: '#f8fafc',
    p1Stroke: '#0f172a',
    p2Color: '#f59e0b',
    p2Stroke: '#1e1b18',
    accent: 'bg-[#f59e0b] text-[#0b0d12] hover:bg-[#fbbf24]',
    hintGlow: '#34d399',
  },
};
