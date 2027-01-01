import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_META } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: `Terms of Use and fair-play guidelines for ${SITE_META.name} traditional Indian board games.`,
  alternates: { canonical: '/terms/' },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f6efe4] text-[#2b1d12]">
      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link href="/" className="text-xs font-bold underline">
          ← Back to {SITE_META.shortName}
        </Link>
        <article className="mt-4 space-y-4 rounded-3xl border border-[#dcc7aa] bg-[#fffaf2] p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold">Terms of Use</h1>
          <p className="text-sm leading-relaxed text-[#74563c]">
            {SITE_META.name} is a traditional board-game collection for entertainment and mental exercise. Virtual coins have no monetary value and there is no real-money wagering, gambling, or cash payout.
          </p>
          <h2 className="text-base font-extrabold">Fair Play</h2>
          <p className="text-sm leading-relaxed text-[#74563c]">
            Automated bots, win-trading, or room manipulation in ranked matchmaking may result in Elo resets or room restrictions.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
