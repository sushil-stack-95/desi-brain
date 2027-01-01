import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import { StrategyArena } from '@/components/StrategyArena';
import { SITE_META, SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Brain & Strategy Hub — Chess, Chaturanga & Kaooa',
  description:
    'Play zero-luck Indian strategy games in 3D: Kaooa, Navakankari (Char-Bhar), Bagh-Bakri, Pallanguzhi, Classic Chess & 4-Player Chaturanga.',
  keywords: [
    'indian strategy board games',
    'kaooa online',
    'navakankari char bhar',
    'bagh bakri aadu puli attam',
    'pallanguzhi mancala',
    '4 player chaturanga',
    'chess 3d offline',
  ],
  alternates: { canonical: '/strategy/' },
  openGraph: {
    title: `Brain & Strategy Hub | ${SITE_META.shortName}`,
    description:
      'Play Kaooa, Navakankari, Bagh-Bakri, Pallanguzhi, Classic Chess & 4-Player Chaturanga offline vs bots or live online.',
    url: `${SITE_URL}/strategy/`,
    images: ['/og-image.png'],
  },
};

export default function StrategyHubPage() {
  return (
    <>
      <StrategyArena />
      <SiteFooter />
    </>
  );
}
