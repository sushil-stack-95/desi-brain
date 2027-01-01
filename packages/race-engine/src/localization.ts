import type { GameKey, LanguageCode } from './types.js';

export interface GameLabels {
  title: string;
  subtitle: string;
  badge?: string;
}

export const GAME_LABELS: Record<GameKey, Record<LanguageCode, GameLabels>> = {
  ludo: {
    en: { title: 'Custom Ludo', subtitle: '2–6 Players • 1–4 Tokens • Classic / Express' },
    hinglish: { title: 'Desi Ludo Arena', subtitle: '2–6 Khiladi • 1–4 Goti • Classic / Express' },
    hi: { title: 'देसी लूडो अखाड़ा', subtitle: '2–6 खिलाड़ी • 1–4 गोटी • क्लासिक / एक्सप्रेस' },
  },
  ashta: {
    en: { title: 'Chowka Bara', subtitle: '4 Cowrie Shells • 5×5 & 7×7 Spiral Race' },
    hinglish: { title: 'Ashta Chamma (Kaudi Khel)', subtitle: '4 Kaudi • 5×5 & 7×7 Chakraview' },
    hi: { title: 'अष्टा चम्मा (कौड़ी खेल)', subtitle: '4 कौड़ी • 5×5 और 7×7 चक्रव्यूह' },
  },
  moksha: {
    en: { title: 'Snakes & Ladders', subtitle: 'Virtues & Vices • 1–100 or Fast 1–50' },
    hinglish: { title: 'Moksha Patam (Saanp-Seedhi)', subtitle: '1–100 Classic ya 1–50 Fast Board' },
    hi: { title: 'मोक्ष पटम (साँप-सीढ़ी)', subtitle: '1–100 क्लासिक या 1–50 तेज़ बोर्ड' },
  },
  pachisi: {
    en: { title: 'Royal Pachisi', subtitle: '2v2 Team Play • Stick Dice (Coming Week 5)' },
    hinglish: { title: 'Pachisi / Chaupar', subtitle: '2v2 Team Play • Paase (Coming Week 5)' },
    hi: { title: 'पचीसी / चौपड़', subtitle: '2v2 टीम खेल • पासे (जल्द आ रहा है)' },
  },
  vimaanam: {
    en: { title: 'Ashtapada', subtitle: 'Ancient 4-Kaudi Track (Coming Week 5)' },
    hinglish: { title: 'Vimaanam / Ashtapada', subtitle: 'Quick Match • Hardcore (Coming Week 5)' },
    hi: { title: 'विमानम / अष्टपद', subtitle: 'तेज़ मुकाबला • हार्डकोर (जल्द आ रहा है)' },
  },
};

export const QUICK_REACTIONS = [
  'Arre bhai!',
  'Bach gaye!',
  'Kya kismat hai!',
  'Kaudi palat gayi!',
  'Shabaash!',
  'Agli baari meri!',
];
