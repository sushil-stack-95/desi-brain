import type { Metadata } from 'next';
import { DesiArenaApp } from '@/components/DesiArenaApp';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_META, SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Kaudi & Chaupar — Ludo, Ashta Chamma & Saanp-Seedhi',
  description:
    'Play Indian heritage race & dice games online & offline: Ludo (4-Arm & 6-Arm Hex), Ashta Chamma (Kaudi), and Moksha Patam (Snakes & Ladders).',
  keywords: [
    'ludo online',
    'ashta chamma kaudi game',
    'moksha patam snakes and ladders',
    'pachisi chaupar game',
    'indian board games online',
  ],
  alternates: { canonical: '/dice/' },
  openGraph: {
    title: `Kaudi & Chaupar Race & Dice Hub | ${SITE_META.shortName}`,
    description:
      'Play 2-6 Player Ludo, Ashta Chamma Kaudi, and Moksha Patam (Snakes & Ladders) with 3D boards, private rooms, and offline bots.',
    url: `${SITE_URL}/dice/`,
    images: ['/og-image.png'],
  },
};

export default function DiceHubPage() {
  return (
    <div className="bg-[#1A0E07] text-amber-50">
      <DesiArenaApp />
      <SiteFooter />
    </div>
  );
}
