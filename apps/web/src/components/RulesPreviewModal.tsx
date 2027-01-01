'use client';

import type { GameKey } from '@desi-brain/race-engine';
import { Sparkles, X } from 'lucide-react';

interface RulesPreviewModalProps {
  gameKey: Extract<GameKey, 'pachisi' | 'vimaanam'> | null;
  onClose: () => void;
}

const PREVIEW_DATA: Record<
  'pachisi' | 'vimaanam',
  { title: string; subtitle: string; bullets: string[] }
> = {
  pachisi: {
    title: 'Pachisi / Royal Chaupar',
    subtitle: 'Scheduled for Week 5+ Expansion',
    bullets: [
      '2–4 players with Solo Free-for-All or authentic 2v2 Team Play (opposite partners help each other finish!).',
      'Choice of 6 Kaudi shells or Traditional Stick Dice (Paase) for authentic royal throws.',
      'Cross-shaped Charkoni center home with capture rules and team safe houses.',
    ],
  },
  vimaanam: {
    title: 'Vimaanam / Ashtapada',
    subtitle: 'Scheduled for Week 5+ Expansion',
    bullets: [
      '2–4 players racing with 4 Cowrie Shells (Kaudi) across the classic Ashtapada track.',
      'Two speed modes: 5-Minute Quick Match and Standard Track.',
      'Safe Houses toggle: play with traditional safe sanctuaries or Hardcore mode (no safe tiles).',
    ],
  },
};

export function RulesPreviewModal({ gameKey, onClose }: RulesPreviewModalProps) {
  if (!gameKey) return null;
  const info = PREVIEW_DATA[gameKey];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#24140B] p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              {info.subtitle}
            </span>
            <h3 className="text-lg font-extrabold text-amber-50 mt-0.5">{info.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="space-y-2 text-xs sm:text-sm text-amber-100/85 list-disc pl-4">
          {info.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-amber-500 text-amber-950 font-bold text-sm"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
