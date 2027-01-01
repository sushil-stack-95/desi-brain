import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_META } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: `Privacy Policy for ${SITE_META.name} web and Android strategy and dice board games.`,
  alternates: { canonical: '/privacy-policy/' },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f6efe4] text-[#2b1d12]">
      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link href="/" className="text-xs font-bold underline">
          ← Back to {SITE_META.shortName}
        </Link>
        <article className="mt-4 space-y-4 rounded-3xl border border-[#dcc7aa] bg-[#fffaf2] p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold">Privacy Policy</h1>
          <p className="text-xs text-[#74563c]">Last updated: December 2026</p>
          <p className="text-sm leading-relaxed">
            <strong>{SITE_META.name}</strong> provides offline and online Indian Strategy &amp; Race board games. Local match history, theme preferences, language choices, coin wallets, and Mind Score stats are stored on your device.
          </p>
          <h2 className="text-base font-extrabold">1. Online Matchmaking &amp; Guest Accounts</h2>
          <p className="text-sm leading-relaxed text-[#74563c]">
            When you join online rooms or ranked matchmaking, a pseudonymous guest ID and display name are used to sync moves, Elo ratings, and leaderboards.
          </p>
          <h2 className="text-base font-extrabold">2. Advertising (AdSense &amp; AdMob)</h2>
          <p className="text-sm leading-relaxed text-[#74563c]">
            Our website and Android app may display Google AdSense or Google AdMob banner, capped interstitial, and optional rewarded ads. Google may use cookies or device advertising identifiers subject to Google Privacy &amp; Terms.
          </p>
          <h2 className="text-base font-extrabold">3. Contact</h2>
          <p className="text-sm leading-relaxed text-[#74563c]">
            For privacy or data requests, email{' '}
            <a href={`mailto:${SITE_META.supportEmail}`} className="underline">
              {SITE_META.supportEmail}
            </a>
            .
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
