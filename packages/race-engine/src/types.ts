export type GameKey = 'ludo' | 'ashta' | 'pachisi' | 'moksha' | 'vimaanam';

export type PlayMode = 'pass_and_play' | 'vs_bot' | 'private_room' | 'quick_match';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export type LanguageCode = 'en' | 'hi' | 'hinglish';

export type BoardThemeKey =
  | 'warm_wood'
  | 'terracotta'
  | 'rangoli_chalk'
  | 'royal_brass'
  | 'minimalist_dark'
  | 'neon_festival';

export type TokenSkinKey = 'kaudi' | 'lakdi_goti' | 'pittal_paase' | 'glass_marble';

export type PlayerColor = 'crimson' | 'saffron' | 'emerald' | 'cobalt' | 'violet' | 'teal';

export const PLAYER_PALETTE: Record<
  PlayerColor,
  { hex: string; light: string; dark: string; label: string }
> = {
  crimson: { hex: '#D93829', light: '#FDE8E6', dark: '#8C1D13', label: 'Sindoor Red' },
  saffron: { hex: '#E69F00', light: '#FFF4D6', dark: '#9A6700', label: 'Kesariya Gold' },
  emerald: { hex: '#1F9D68', light: '#DFF7EC', dark: '#115E3E', label: 'Panna Green' },
  cobalt: { hex: '#2563EB', light: '#E5EEFF', dark: '#173E99', label: 'Neel Blue' },
  violet: { hex: '#8B5CF6', light: '#EFE9FF', dark: '#542CA8', label: 'Jamuni Violet' },
  teal: { hex: '#0D9488', light: '#DFF7F4', dark: '#0B5E57', label: 'Morpankh Teal' },
};

export const SEAT_COLORS: PlayerColor[] = [
  'crimson',
  'emerald',
  'saffron',
  'cobalt',
  'violet',
  'teal',
];

export interface PlayerSetup {
  id: string;
  name: string;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
  color?: PlayerColor;
}

export interface TokenState {
  id: string;
  playerId: string;
  index: number;
  /**
   * Game-specific progress value:
   * - Ludo: -1 = yard, 0..lastOuter = outer track, >lastOuter..home = home column/center
   * - Ashta Chamma: -1 = off/start (or 0 = home cross), 0..max = spiral path
   * - Moksha Patam: 0 = off-board start, 1..target = square number
   */
  progress: number;
  finished: boolean;
}

export interface PlayerState {
  id: string;
  seatIndex: number;
  name: string;
  color: PlayerColor;
  isBot: boolean;
  botDifficulty: BotDifficulty;
  hasCaptured: boolean;
  finishedRank: number | null;
  tokens: TokenState[];
}

export interface DiceRollResult {
  kind: 'standard_die' | 'kaudi_4';
  value: number;
  shells?: boolean[];
  grantsExtraTurn: boolean;
  label: string;
}

export interface LegalMove {
  tokenId: string;
  fromProgress: number;
  toProgress: number;
  willCapture: boolean;
  capturedTokenIds: string[];
  willFinish: boolean;
  specialEvent?: 'ladder' | 'snake' | 'enter_board' | 'home_stretch';
  specialDestination?: number;
}

export interface LudoConfig {
  gameKey: 'ludo';
  playerCount: number;
  gotiCount: 1 | 2 | 3 | 4;
  mode: 'classic' | 'express';
  safeZonesEnabled: boolean;
  turnTimerSec: 0 | 10 | 20;
}

export interface AshtaConfig {
  gameKey: 'ashta';
  playerCount: number;
  gotiCount: 2 | 3 | 4;
  boardSize: 5 | 7;
  captureCompulsory: boolean;
  turnTimerSec: 0 | 10 | 20;
}

export interface MokshaConfig {
  gameKey: 'moksha';
  playerCount: number;
  gotiCount: 1 | 2;
  boardMode: 'classic_100' | 'fast_50';
  bonusLadder: boolean;
  turnTimerSec: 0 | 10 | 20;
}

export type ActiveGameConfig = LudoConfig | AshtaConfig | MokshaConfig;

export interface GameLogEntry {
  id: string;
  playerId: string;
  message: string;
  timestamp: number;
}

export interface UnifiedGameState {
  matchId: string;
  gameKey: 'ludo' | 'ashta' | 'moksha';
  config: ActiveGameConfig;
  phase: 'awaiting_roll' | 'awaiting_move' | 'finished';
  players: PlayerState[];
  currentTurnIndex: number;
  consecutiveBonusRolls: number;
  lastRoll: DiceRollResult | null;
  legalMoves: LegalMove[];
  winnerIds: string[];
  turnCount: number;
  logs: GameLogEntry[];
}
