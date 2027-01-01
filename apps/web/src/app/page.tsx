import type { Metadata } from 'next';
import { SiteFooter } from '@/components/SiteFooter';
import { UnifiedLanding } from '@/components/UnifiedLanding';
import { SITE_META, SITE_URL } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `${SITE_META.name} — Strategy, Ludo, Kaudi & Chess Online`,
  description: SITE_META.description,
  alternates: { canonical: '/' },
  openGraph: {
    title: `${SITE_META.name} — ${SITE_META.alternateName}`,
    description: SITE_META.description,
    url: `${SITE_URL}/`,
    images: ['/og-image.png'],
  },
};

const HOME_FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Which Indian board games are included in Desi Brain & Chaupar Arena?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Brain & Strategy games include Kaooa, Navakankari (Char-Bhar), Bagh-Bakri (Aadu Puli Attam), Pallanguzhi, Classic Chess, and 4-Player Chaturanga. Race & Dice games include Desi Ludo (4-Arm & 6-Arm Hex), Ashta Chamma (Kaudi Khel), and Moksha Patam (Snakes & Ladders).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I play offline without internet?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. All games support 1-device Pass & Play and offline AI Bots on both Web and the Android app.',
      },
    },
    {
      '@type': 'Question',
      name: 'Are Hindi and Hinglish rules supported?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Every game detail guide and in-game toolbar supports English, Hinglish, and Hindi instructions.',
      },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_FAQ_JSON_LD) }}
      />
      <UnifiedLanding />
      <SiteFooter />
    </>
  );
}
