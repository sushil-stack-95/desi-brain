import type { Metadata, Viewport } from 'next';
import { AnalyticsScript } from '@/components/AnalyticsScript';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SITE_META, SITE_URL } from '@/lib/siteConfig';
import './globals.css';

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_META.name} — ${SITE_META.alternateName}`,
    template: `%s | ${SITE_META.shortName}`,
  },
  description: SITE_META.description,
  keywords: [
    'Desi Brain',
    'Kaudi Chaupar',
    'Chaturanga 4 player',
    'Kaooa game online',
    'Navakankari Char Bhar',
    'Bagh Bakri Aadu Puli Attam',
    'Pallanguzhi online',
    'Ludo 6 player hex online',
    'Ashta Chamma Kaudi',
    'Moksha Patam Saanp Seedhi',
    'Indian board games online offline',
    'offline chess 3D India',
  ],
  alternates: {
    canonical: '/',
  },
  verification: googleVerification ? { google: googleVerification } : undefined,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: SITE_META.name,
    title: `${SITE_META.name} — ${SITE_META.alternateName}`,
    description: SITE_META.description,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Desi Brain & Chaupar Arena — Indian Heritage Board Games',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_META.name} — ${SITE_META.alternateName}`,
    description: SITE_META.description,
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#17130d',
};

const GLOBAL_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: SITE_META.name,
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
      email: SITE_META.supportEmail,
    },
    {
      '@type': 'WebSite',
      name: SITE_META.name,
      alternateName: SITE_META.alternateName,
      url: SITE_URL,
    },
    {
      '@type': 'SoftwareApplication',
      name: SITE_META.name,
      applicationCategory: 'GameApplication',
      operatingSystem: 'Web, Android',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
      description: SITE_META.description,
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(GLOBAL_JSON_LD) }}
        />
        {children}
        <OfflineBanner />
        <AnalyticsScript />
      </body>
    </html>
  );
}
