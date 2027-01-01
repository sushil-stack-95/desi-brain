export type GameKey =
  | 'kaooa'
  | 'navakankari'
  | 'bagh_bakri'
  | 'pallanguzhi'
  | 'chess'
  | 'chaturanga_4p';

export type BotDifficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'master';

export type GameMode =
  | 'pass_and_play'
  | 'bot'
  | 'private_room'
  | 'casual_online'
  | 'ranked_online';

export type TimeControlKey = 'untimed' | 'bullet_1m' | 'blitz_3m' | 'blitz_5m' | 'rapid_10m';

export interface BoardPoint {
  id: number;
  x: number;
  y: number;
}

export interface EngineMoveResult<S> {
  valid: boolean;
  state: S;
  captured?: boolean;
  formedMill?: boolean;
  error?: string;
}

export interface EloResult {
  newRatingA: number;
  newRatingB: number;
  deltaA: number;
  deltaB: number;
}

/**
 * Standard FIDE-style Elo update (K=32 for agile mobile matchmaking).
 * scoreA: 1 for A win, 0.5 for draw, 0 for B win.
 */
export function calculateElo(
  ratingA: number,
  ratingB: number,
  scoreA: 0 | 0.5 | 1,
  kFactor = 32,
): EloResult {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  const expectedB = 1 - expectedA;
  const scoreB = 1 - scoreA;
  const deltaA = Math.round(kFactor * (scoreA - expectedA));
  const deltaB = Math.round(kFactor * (scoreB - expectedB));
  return {
    newRatingA: Math.max(400, ratingA + deltaA),
    newRatingB: Math.max(400, ratingB + deltaB),
    deltaA,
    deltaB,
  };
}

export interface GameMetadata {
  key: GameKey;
  players: string;
  title: { en: string; hinglish: string; hi: string };
  subtitle: { en: string; hinglish: string; hi: string };
  badge: string;
  estimatedMinutes: string;
}

export const GAME_ROSTER: GameMetadata[] = [
  {
    key: 'kaooa',
    players: '2P Asymmetrical',
    title: { en: 'Kaooa (Vulture & Crows)', hinglish: 'Kaooa (Baaz vs Kawwe)', hi: 'कौआ (बाज़ बनाम कौवे)' },
    subtitle: {
      en: '1 Vulture hunts 7 Crows on a 10-point star board',
      hinglish: '1 Baaz aur 7 Kawwe ki star-board takkar',
      hi: 'तारे जैसे 10-बिंदु बोर्ड पर 1 बाज़ और 7 कौवों की रणनीतिक जंग',
    },
    badge: 'Asymmetric Classic',
    estimatedMinutes: '3–6 min',
  },
  {
    key: 'navakankari',
    players: '2P',
    title: { en: 'Navakankari (Char-Bhar)', hinglish: 'Navakankari (Char-Bhar)', hi: 'नवकंकरी (चार-भर)' },
    subtitle: {
      en: 'Form 3-in-a-row mills across 6, 9, or 12 Men variants',
      hinglish: '3-in-a-row mill banao aur opponent ki goti hatao',
      hi: 'तीन गोटियों की कतार बनाकर विपक्षी की गोटी हटाएं',
    },
    badge: '6 / 9 / 12 Variants',
    estimatedMinutes: '5–10 min',
  },
  {
    key: 'bagh_bakri',
    players: '2P Asymmetrical',
    title: { en: 'Bagh-Bakri (Aadu Puli)', hinglish: 'Bagh-Bakri (3 Bagh vs 15 Bakri)', hi: 'बाघ-बकरी (आदु पुली)' },
    subtitle: {
      en: 'Tigers leap to capture while Goats coordinate a trap',
      hinglish: 'Bagh chhalang lagaye, Bakri ghera bandi kare',
      hi: 'बाघ छलांग से शिकार करे और बकरियाँ घेराबंदी करें',
    },
    badge: 'Standard & Mini',
    estimatedMinutes: '5–10 min',
  },
  {
    key: 'pallanguzhi',
    players: '2P',
    title: { en: 'Pallanguzhi (Alaguli Mane)', hinglish: 'Pallanguzhi (Seed Mancala)', hi: 'पल्लंगुली (अलगुली मने)' },
    subtitle: {
      en: 'South Indian relay seed-sowing & pit-capture duel',
      hinglish: 'Bej baantne aur pit capture karne ka classic khel',
      hi: 'बीज बोने और गड्ढे जीतने का पारंपरिक दक्षिण भारतीय खेल',
    },
    badge: '2×5 & 2×7 Pits',
    estimatedMinutes: '4–8 min',
  },
  {
    key: 'chess',
    players: '2P',
    title: { en: 'Classic Chess (Shatranj)', hinglish: 'Classic Chess (Shatranj)', hi: 'शतरंज (क्लासिक)' },
    subtitle: {
      en: 'Full 8×8 Chess with Bullet, Blitz, Rapid & Bot levels',
      hinglish: '8×8 Chess with Bullet/Blitz/Rapid aur smart AI bot',
      hi: 'बुलेट, ब्लिट्ज़ और रैपिड टाइम कंट्रोल के साथ 8×8 शतरंज',
    },
    badge: 'Bullet · Blitz · Rapid',
    estimatedMinutes: '3–15 min',
  },
  {
    key: 'chaturanga_4p',
    players: '4P (FFA / 2v2)',
    title: { en: '4-Player Chaturanga', hinglish: '4-Player Chaturanga (Chaturaji)', hi: 'चतुरंग (4 खिलाड़ी)' },
    subtitle: {
      en: 'Ancient Indian 4-army 8×8 warfare: Free-for-All or 2v2',
      hinglish: 'Prachin Bharat ka 4-army 8×8 Chaturanga yuddh',
      hi: 'प्राचीन भारतीय चार-सेना 8×8 युद्ध: फ्री-फॉर-ऑल या 2v2',
    },
    badge: '4P FFA / 2v2',
    estimatedMinutes: '8–15 min',
  },
];
