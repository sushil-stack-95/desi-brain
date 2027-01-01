export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://desibrain.in').replace(/\/$/, '');

export const SITE_META = {
  name: 'Desi Brain & Chaupar Arena',
  shortName: 'Desi Arena',
  alternateName: 'Chaturanga, Kaudi & Chal',
  description:
    'Play 9 Indian board games offline & online in 3D: Kaooa, Navakankari, Bagh-Bakri, Pallanguzhi, Chess, Chaturanga, Ludo, Ashta Chamma & Saanp-Seedhi.',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@desibrain.in',
  androidAppId: 'in.desibrain.arena',
};

export interface GameSeoEntry {
  slug: string;
  gameKey:
    | 'kaooa'
    | 'navakankari'
    | 'bagh_bakri'
    | 'pallanguzhi'
    | 'chess'
    | 'chaturanga_4p'
    | 'ludo'
    | 'ashta'
    | 'moksha';
  category: 'strategy' | 'race';
  name: string;
  players: string;
  duration: string;
  tagline: string;
  keywords: string;
  history: string;
}

export const GAME_SEO_PAGES: GameSeoEntry[] = [
  {
    slug: 'kaooa',
    gameKey: 'kaooa',
    category: 'strategy',
    name: 'Kaooa (Vulture & Crows)',
    players: '2 Players',
    duration: '5–8 min',
    tagline: 'Asymmetrical star-board hunt: 7 Crows trap 1 leaping Vulture.',
    keywords: 'kaooa game online, vulture and crows board game, baaz vs kawwe, indian hunt game',
    history:
      'Kaooa is an ancient asymmetrical Indian hunt game played on a 5-pointed pentagram star board. One agile Vulture (Baaz) hunts 7 Crows (Kawwe) that work together to surround and immobilize it.',
  },
  {
    slug: 'navakankari',
    gameKey: 'navakankari',
    category: 'strategy',
    name: 'Navakankari (Char-Bhar)',
    players: '2 Players',
    duration: '6–10 min',
    tagline: 'Build 3-in-a-row mills across 6-Men, 9-Men & 12-Men boards.',
    keywords: 'navakankari online, char bhar game, nine mens morris india, 12 mens morris, barah goti',
    history:
      'Known across India as Char-Bhar, Navakankari, or Saalu Mane Ata, this concentric-square alignment game challenges players to build 3-in-a-row mills across 6-Men, 9-Men, and 12-Men diagonal boards.',
  },
  {
    slug: 'bagh-bakri',
    gameKey: 'bagh_bakri',
    category: 'strategy',
    name: 'Bagh-Bakri (Aadu Puli Attam)',
    players: '2 Players',
    duration: '5–10 min',
    tagline: 'Tigers leap to hunt Goats while Goats coordinate to lock Tigers.',
    keywords: 'bagh bakri game, aadu puli attam online, tigers and goats board game, bagh chal india',
    history:
      'Aadu Puli Attam (Goats & Tigers) is a beloved South and Central Indian asymmetrical strategy classic. Three Tigers leap along geometric rays to capture Goats while 15 Goats coordinate to lock down every Tiger.',
  },
  {
    slug: 'pallanguzhi',
    gameKey: 'pallanguzhi',
    category: 'strategy',
    name: 'Pallanguzhi (Alaguli Mane)',
    players: '2 Players',
    duration: '6–12 min',
    tagline: 'Classic South Indian cowrie & seed-sowing Mancala arithmetic.',
    keywords: 'pallanguzhi online, alaguli mane game, indian mancala, seed sowing board game',
    history:
      'Pallanguzhi is a traditional Tamil and Kannada counting-and-relay Mancala game played with cowrie shells or seeds across 2×5 or 2×7 wooden pits, blending arithmetic foresight with tactical pit captures.',
  },
  {
    slug: 'chess',
    gameKey: 'chess',
    category: 'strategy',
    name: 'Classic Chess (Shatranj)',
    players: '2 Players',
    duration: '2–20 min',
    tagline: 'Sculpted 3D Chess with Bullet, Blitz, Rapid & 5 Bot tiers.',
    keywords: 'chess online india, shatranj game, bullet blitz rapid chess, offline chess bot',
    history:
      'Modern 8×8 Chess descended directly from India’s ancient Shatranj and Chaturanga. Play Bullet (1m), Blitz (3m/5m), Rapid (10m), or untimed matches offline against 5 bot tiers or live with friends.',
  },
  {
    slug: 'chaturanga-4p',
    gameKey: 'chaturanga_4p',
    category: 'strategy',
    name: '4-Player Chaturanga (Chaturaji)',
    players: '4 Players (FFA / 2v2)',
    duration: '10–20 min',
    tagline: 'Ancient four-army war board in Free-for-All or 2v2 Alliance.',
    keywords: 'chaturanga 4 player online, chaturaji chess, four player indian chess, 2v2 chess',
    history:
      'Chaturanga (Chaturaji) is the 1,400-year-old four-army Indian ancestor of chess played on an 8×8 board. Four corner armies march clockwise in Free-for-All or 2v2 Alliance warfare to capture opposing Rajas.',
  },
  {
    slug: 'ludo',
    gameKey: 'ludo',
    category: 'race',
    name: 'Desi Ludo (Pachisi & Hex)',
    players: '2–6 Players',
    duration: '5–15 min',
    tagline: '4-Arm Cross & 6-Arm Hex boards with Classic & Express modes.',
    keywords: 'ludo game online, 6 player hex ludo, express ludo, pachisi chaupar board game',
    history:
      'Inspired by India’s royal Pachisi and Chaupar courts, Desi Ludo lets 2 to 6 players race 1–4 gotis across 4-arm Cross or 6-arm Hex boards in Classic or fast Express modes.',
  },
  {
    slug: 'ashta-chamma',
    gameKey: 'ashta',
    category: 'race',
    name: 'Ashta Chamma (Kaudi Khel)',
    players: '2–4 Players',
    duration: '6–12 min',
    tagline: 'Toss 4 Kaudi cowrie shells on 5×5 & 7×7 inward spiral grids.',
    keywords: 'ashta chamma online, kaudi khel, 4 cowrie shells game, chowka bara indian board game',
    history:
      'Ashta Chamma (Chowka Bara) is a classic 5×5 and 7×7 inward spiral race played with 4 cowrie shells (Kaudis). Capture opponent tokens in the outer ring to unlock your inner gate home.',
  },
  {
    slug: 'moksha-patam',
    gameKey: 'moksha',
    category: 'race',
    name: 'Moksha Patam (Saanp-Seedhi)',
    players: '2–6 Players',
    duration: '3–8 min',
    tagline: 'Climb virtue ladders and dodge snakes in 1–100 or 1–50 Sprint.',
    keywords: 'moksha patam online, saanp seedhi game, ancient snakes and ladders india',
    history:
      'Moksha Patam is the original Indian wisdom board behind modern Snakes & Ladders. Roll the dice to climb virtue ladders toward Nirvana (cell 100 or 50) while dodging tempting serpents.',
  },
];
