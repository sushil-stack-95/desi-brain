'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ApkDownloadButton } from '@/components/ApkDownloadButton';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Crown,
  Dices,
  Flame,
  Grid3x3,
  Layers,
  Play,
  Shield,
  Sparkles,
  Star,
  Swords,
  Users,
  Wifi,
} from 'lucide-react';
import { GAME_SEO_PAGES, SITE_META, type GameSeoEntry } from '@/lib/siteConfig';

function cardIcon(gameKey: GameSeoEntry['gameKey']) {
  switch (gameKey) {
    case 'kaooa':
      return <Star className="h-5 w-5" />;
    case 'navakankari':
      return <Grid3x3 className="h-5 w-5" />;
    case 'bagh_bakri':
      return <Shield className="h-5 w-5" />;
    case 'pallanguzhi':
      return <Layers className="h-5 w-5" />;
    case 'chess':
      return <Crown className="h-5 w-5" />;
    case 'chaturanga_4p':
      return <Swords className="h-5 w-5" />;
    case 'ludo':
      return <Dices className="h-5 w-5" />;
    case 'ashta':
      return <Flame className="h-5 w-5" />;
    case 'moksha':
      return <Sparkles className="h-5 w-5" />;
  }
}

export function UnifiedLanding() {
  const [filter, setFilter] = useState<'all' | 'strategy' | 'race'>('all');

  const strategyGames = GAME_SEO_PAGES.filter((g) => g.category === 'strategy');
  const raceGames = GAME_SEO_PAGES.filter((g) => g.category === 'race');

  const renderCard = (game: GameSeoEntry) => {
    const isRace = game.category === 'race';
    return (
      <Link
        key={game.slug}
        href={`/games/${game.slug}/`}
        className="group flex flex-col justify-between rounded-2xl border border-amber-200/15 bg-[#2a190e]/90 p-5 text-left shadow-md transition-all duration-200 hover:-translate-y-1 hover:border-amber-400/50 hover:bg-[#352012] hover:shadow-xl"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                isRace
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
              }`}
            >
              {isRace ? 'Race & Dice' : 'Brain & Strategy'}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-700 text-amber-50 shadow-sm transition-transform group-hover:scale-105">
              {cardIcon(game.gameKey)}
            </span>
          </div>

          <h3 className="mt-3.5 text-base font-extrabold text-amber-50 group-hover:text-amber-300 sm:text-lg">
            {game.name}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-100/80">
            {game.tagline}
          </p>
          <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-amber-200/60">
            {game.history}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-amber-200/10 pt-3 text-xs">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-200/75">
            <span>{game.players}</span>
            <span>·</span>
            <span>{game.duration}</span>
          </div>
          <span className="inline-flex items-center gap-1 font-extrabold text-amber-400 group-hover:translate-x-0.5 transition-transform">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Details &amp; Rules</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1a0f08] via-[#26160c] to-[#140b05] text-amber-50">
      {/* Unified Sticky Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-amber-200/10 bg-[#160c06]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-700 shadow-lg">
              <Crown className="h-5 w-5 text-amber-50" />
            </span>
            <div>
              <div className="text-base font-extrabold tracking-tight leading-none text-amber-50 sm:text-lg">
                {SITE_META.name}
              </div>
              <div className="text-[10px] font-semibold text-amber-200/70">
                Strategy + Race &amp; Dice Heritage Platform
              </div>
            </div>
          </Link>

          <nav
            aria-label="Arena Hub Switcher"
            className="flex flex-wrap items-center rounded-xl border border-amber-200/15 bg-black/40 p-0.5 text-[11px] font-bold sm:text-xs"
          >
            <span className="rounded-lg bg-amber-500 px-3 py-1.5 text-amber-950 shadow-sm">
              Home
            </span>
            <Link
              href="/strategy"
              className="rounded-lg px-3 py-1.5 text-amber-100/80 transition hover:bg-white/10 hover:text-amber-50"
            >
              Brain &amp; Strategy
            </Link>
            <Link
              href="/dice"
              className="rounded-lg px-3 py-1.5 text-amber-100/80 transition hover:bg-white/10 hover:text-amber-50"
            >
              Race &amp; Dice
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero Section */}
        <section className="rounded-3xl border border-amber-300/20 bg-gradient-to-br from-[#351f11] via-[#28170d] to-[#1e1008] p-6 shadow-2xl sm:p-9">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Unified 3D Indian Board Games · Web &amp; Android</span>
              </div>
              <h1 className="mt-3 text-2xl font-black tracking-tight text-amber-50 sm:text-4xl">
                One Arena for Classic Indian Strategy &amp; Dice Games
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-amber-100/80 sm:text-base">
                Explore <strong>9 traditional heritage boards</strong> across both zero-luck mind sports and fast family dice races. Tap any game card below to inspect rules, Hinglish guides &amp; history, or jump straight into 3D offline bots and multiplayer rooms.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/strategy"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-extrabold text-amber-950 shadow-lg transition hover:bg-amber-400"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Open Brain &amp; Strategy Hub (6)</span>
                </Link>
                <Link
                  href="/dice"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-5 py-2.5 text-sm font-extrabold text-emerald-200 shadow-lg transition hover:bg-emerald-500/30"
                >
                  <Dices className="h-4 w-4" />
                  <span>Open Race &amp; Dice Hub (Ludo / Kaudi)</span>
                </Link>
                <ApkDownloadButton />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[340px]">
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5 text-center">
                <Bot className="mx-auto h-5 w-5 text-amber-400" />
                <div className="mt-1.5 text-xs font-extrabold">Offline Bots</div>
                <div className="text-[10px] text-amber-200/70">Play anytime</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5 text-center">
                <Users className="mx-auto h-5 w-5 text-emerald-400" />
                <div className="mt-1.5 text-xs font-extrabold">Pass &amp; Play</div>
                <div className="text-[10px] text-amber-200/70">2 to 6 players</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5 text-center">
                <Wifi className="mx-auto h-5 w-5 text-sky-400" />
                <div className="mt-1.5 text-xs font-extrabold">Online Rooms</div>
                <div className="text-[10px] text-amber-200/70">Code &amp; Elo</div>
              </div>
            </div>
          </div>
        </section>

        {/* Category Filter Pills */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', `All Games (${GAME_SEO_PAGES.length})`],
                ['strategy', `Brain & Strategy (${strategyGames.length})`],
                ['race', `Race & Dice (${raceGames.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  filter === key
                    ? 'bg-amber-500 text-amber-950 shadow-sm'
                    : 'border border-amber-200/15 bg-black/30 text-amber-100/80 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs font-semibold text-amber-200/70">
            Click any game card to view full details, rules &amp; play launcher
          </p>
        </div>

        {/* Category 1: Brain & Strategy Games */}
        {(filter === 'all' || filter === 'strategy') && (
          <section className="mt-7" aria-labelledby="strategy-heading">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="strategy-heading" className="text-xl font-black text-amber-100">
                  Brain &amp; Strategy Games (Zero-Luck Mind Sports)
                </h2>
                <p className="text-xs text-amber-200/75">
                  Pure tactical calculation with sculpted 3D chess figurines, star-board captures &amp; Mancala counting.
                </p>
              </div>
              <Link
                href="/strategy"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-400 hover:underline"
              >
                <span>Launch Strategy Hub</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {strategyGames.map(renderCard)}
            </div>
          </section>
        )}

        {/* Category 2: Race & Dice Games */}
        {(filter === 'all' || filter === 'race') && (
          <section className="mt-10" aria-labelledby="race-heading">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="race-heading" className="text-xl font-black text-amber-100">
                  Race &amp; Dice Games (Kaudi &amp; Chaupar Hub)
                </h2>
                <p className="text-xs text-amber-200/75">
                  Toss 3D dice and 4 Kaudi cowrie shells across Ludo (4-Arm &amp; 6-Arm Hex), Ashta Chamma, and Moksha Patam.
                </p>
              </div>
              <Link
                href="/dice"
                className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-300 hover:underline"
              >
                <span>Launch Race &amp; Dice Hub</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {raceGames.map(renderCard)}
            </div>
          </section>
        )}

        {/* Unified FAQ Section (matches FAQPage Schema on /) */}
        <section className="mt-12 rounded-3xl border border-amber-200/15 bg-[#23140b]/85 p-6">
          <h2 className="text-lg font-black text-amber-100">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3 text-xs">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <h3 className="font-extrabold text-amber-300">
                Which games are included in Desi Arena?
              </h3>
              <p className="mt-1.5 leading-relaxed text-amber-100/75">
                6 Brain &amp; Strategy games (Kaooa, Navakankari, Bagh-Bakri, Pallanguzhi, Chess, 4-Player Chaturanga) plus 3 Race &amp; Dice games (Desi Ludo 2–6P, Ashta Chamma Kaudi, Moksha Patam Snakes &amp; Ladders).
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <h3 className="font-extrabold text-amber-300">
                Can I play offline without internet?
              </h3>
              <p className="mt-1.5 leading-relaxed text-amber-100/75">
                Yes! Every game supports 1-device Pass &amp; Play and offline AI bots on both Web browsers and the Android app, plus optional Private Rooms online.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <h3 className="font-extrabold text-amber-300">
                Are Hindi and Hinglish guides included?
              </h3>
              <p className="mt-1.5 leading-relaxed text-amber-100/75">
                Yes — switch anytime between English, Hinglish, and Hindi (`हिन्दी`) inside the games and on every game details page.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
