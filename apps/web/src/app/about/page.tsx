import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { GAME_SEO_PAGES, SITE_META } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: `About ${SITE_META.name}`,
  description: `Learn about ${SITE_META.name} — 9 classic Indian Strategy, Chess, Kaudi, Ludo & Saanp-Seedhi board games for web and Android.`,
  alternates: { canonical: '/about/' },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#f6efe4] text-[#2b1d12]">
      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link href="/" className="text-xs font-bold underline">
          ← Back to {SITE_META.shortName}
        </Link>
        <article className="mt-4 space-y-4 rounded-3xl border border-[#dcc7aa] bg-[#fffaf2] p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold">About {SITE_META.name}</h1>
          <p className="text-sm leading-relaxed text-[#74563c]">
            {SITE_META.name} brings classic Indian Strategy &amp; Race board games into a unified 3D arena with valid-move hints, multilingual rules (English, Hinglish, and Hindi), offline AI bots, and live multiplayer rooms.
          </p>
          <h2 className="text-base font-extrabold">Included Games</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-[#74563c]">
            {GAME_SEO_PAGES.map((g) => (
              <li key={g.slug}>
                <Link href={`/games/${g.slug}`} className="font-bold text-[#9b441b] underline">
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
