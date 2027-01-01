import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteFooter } from '@/components/SiteFooter';
import { RULE_CARDS } from '@/lib/i18n';
import { GAME_SEO_PAGES, SITE_META, SITE_URL } from '@/lib/siteConfig';

export const dynamicParams = false;

export function generateStaticParams() {
  return GAME_SEO_PAGES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = GAME_SEO_PAGES.find((g) => g.slug === slug);
  if (!page) return {};
  const rule = RULE_CARDS[page.gameKey].en;
  const desc = `${rule.shortSummary} Learn step-by-step rules and play free online or offline.`.slice(0, 155);
  return {
    title: `${page.name} Rules`,
    description: desc,
    keywords: page.keywords,
    alternates: { canonical: `/games/${page.slug}/` },
    openGraph: {
      title: `${page.name} | ${SITE_META.shortName}`,
      description: desc,
      url: `${SITE_URL}/games/${page.slug}/`,
      images: ['/og-image.png'],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${page.name} | ${SITE_META.shortName}`,
      description: desc,
      images: ['/og-image.png'],
    },
  };
}

export default async function GameGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = GAME_SEO_PAGES.find((g) => g.slug === slug);
  if (!page) notFound();

  const en = RULE_CARDS[page.gameKey].en;
  const hinglish = RULE_CARDS[page.gameKey].hinglish;
  const hi = RULE_CARDS[page.gameKey].hi;
  const playHref =
    page.category === 'race'
      ? `/dice/?game=${page.gameKey}`
      : `/strategy/?game=${page.gameKey}`;

  const relatedGames = GAME_SEO_PAGES.filter(
    (g) => g.slug !== page.slug && g.category === page.category,
  ).slice(0, 3);

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        name: `How to Play ${page.name}`,
        description: en.goal,
        step: en.steps.map((s, idx) => ({
          '@type': 'HowToStep',
          position: idx + 1,
          name: s.title,
          text: s.detail,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: page.category === 'race' ? 'Race & Dice Hub' : 'Brain & Strategy Hub',
            item: `${SITE_URL}${page.category === 'race' ? '/dice/' : '/strategy/'}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: page.name,
            item: `${SITE_URL}/games/${page.slug}/`,
          },
        ],
      },
      {
        '@type': 'VideoGame',
        name: page.name,
        description: page.history,
        gamePlatform: ['Web Browser', 'Android'],
        applicationCategory: 'GameApplication',
        playMode: ['SinglePlayer', 'MultiPlayer'],
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        url: `${SITE_URL}/games/${page.slug}/`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#f6efe4] text-[#2b1d12]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <main className="mx-auto max-w-4xl px-5 py-10">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-2">
            <Link href="/" className="rounded-xl border border-[#dcc7aa] bg-[#fffaf2] px-3.5 py-2 hover:bg-[#f0e3cf]">
              ← All Games
            </Link>
            <Link href={playHref} className="rounded-xl bg-[#9b441b] px-4 py-2 text-white hover:bg-[#823612]">
              Play {page.name} Now →
            </Link>
          </div>
          <Link href="/about/" className="underline">
            About {SITE_META.shortName}
          </Link>
        </nav>

        <article className="rounded-3xl border border-[#dcc7aa] bg-[#fffaf2] p-6 shadow-sm sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider">
            <span className="rounded-full bg-[#9b441b]/15 px-3 py-1 text-[#9b441b]">
              {page.category === 'race' ? 'Race & Dice Hub' : 'Brain & Strategy Hub'}
            </span>
            <span className="rounded-full border border-[#dcc7aa] px-3 py-1 text-[#74563c]">
              {page.players}
            </span>
            <span className="rounded-full border border-[#dcc7aa] px-3 py-1 text-[#74563c]">
              {page.duration}
            </span>
          </div>

          <h1 className="text-2xl font-extrabold sm:text-3xl">{page.name}</h1>
          <p className="mt-2 text-sm font-semibold text-[#9b441b]">{page.tagline}</p>
          <p className="mt-3 text-sm leading-relaxed text-[#74563c]">{page.history}</p>

          <section className="mt-6 rounded-2xl border border-[#dcc7aa] bg-[#f6efe4] p-4">
            <h2 className="text-base font-extrabold">Win Condition</h2>
            <p className="mt-1 text-sm">{en.goal}</p>
          </section>

          <section className="mt-6">
            <h2 className="text-lg font-extrabold">How to Play (Step by Step)</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {en.steps.map((s, i) => (
                <div key={i} className="rounded-2xl border border-[#dcc7aa] p-4">
                  <h3 className="text-sm font-extrabold text-[#9b441b]">
                    Step {i + 1}: {s.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#74563c]">{s.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#dcc7aa] p-4">
              <h2 className="text-sm font-extrabold">Controls</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#74563c]">{en.controls}</p>
            </div>
            <div className="rounded-2xl border border-[#dcc7aa] p-4">
              <h2 className="text-sm font-extrabold">Strategy Tip</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#74563c]">{en.proTip}</p>
            </div>
          </section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#dcc7aa] p-4">
              <h2 className="text-sm font-extrabold">Kaise Khela Jayega (Hinglish)</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#74563c]">{hinglish.goal}</p>
              <p className="mt-2 text-xs text-[#9b441b]">{hinglish.controls}</p>
            </div>
            <div className="rounded-2xl border border-[#dcc7aa] p-4">
              <h2 className="text-sm font-extrabold">नियम सारांश (हिन्दी)</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#74563c]">{hi.goal}</p>
              <p className="mt-2 text-xs text-[#9b441b]">{hi.controls}</p>
            </div>
          </section>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={playHref}
              className="inline-block rounded-xl bg-[#9b441b] px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#823612]"
            >
              Launch {page.name} Interactive Board →
            </Link>
            <Link
              href="/"
              className="inline-block rounded-xl border border-[#dcc7aa] bg-[#f6efe4] px-5 py-2.5 text-sm font-extrabold text-[#2b1d12] hover:bg-[#ecdcc5]"
            >
              Browse All 9 Games
            </Link>
          </div>
        </article>

        {/* Related Games for internal SEO linking */}
        <section className="mt-8">
          <h2 className="text-base font-extrabold">More Games in This Hub</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {relatedGames.map((rg) => (
              <Link
                key={rg.slug}
                href={`/games/${rg.slug}/`}
                className="rounded-2xl border border-[#dcc7aa] bg-[#fffaf2] p-4 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="text-xs font-extrabold text-[#9b441b]">{rg.players}</div>
                <div className="mt-1 text-sm font-extrabold">{rg.name}</div>
                <p className="mt-1 text-xs text-[#74563c]">{rg.tagline}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
