import Link from 'next/link';
import { ApkDownloadButton } from '@/components/ApkDownloadButton';
import { GAME_SEO_PAGES, SITE_META } from '@/lib/siteConfig';

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-black/10 px-4 py-8 text-xs opacity-85 dark:border-white/10">
      <div className="mx-auto grid max-w-7xl gap-6 sm:grid-cols-3">
        <div>
          <div className="text-sm font-extrabold">{SITE_META.name}</div>
          <p className="mt-1 leading-relaxed opacity-80">
            Traditional Indian Strategy &amp; Race board games built for web and Android.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-3 font-bold">
            <Link href="/" className="underline underline-offset-2 hover:opacity-100">
              All Games Home
            </Link>
            <Link href="/strategy" className="underline underline-offset-2 hover:opacity-100">
              Brain &amp; Strategy Hub
            </Link>
            <Link href="/dice" className="underline underline-offset-2 hover:opacity-100">
              Race &amp; Dice Hub
            </Link>
          </div>
          <div className="mt-3">
            <ApkDownloadButton compact />
          </div>
        </div>
        <div>
          <div className="mb-2 font-bold uppercase tracking-wider opacity-75">Game Rules &amp; Guides</div>
          <ul className="grid grid-cols-2 gap-1.5">
            {GAME_SEO_PAGES.map((g) => (
              <li key={g.slug}>
                <Link href={`/games/${g.slug}`} className="underline-offset-2 hover:underline">
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-2 font-bold uppercase tracking-wider opacity-75">Information &amp; Legal</div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
            <li>
              <Link href="/about" className="underline-offset-2 hover:underline">
                About
              </Link>
            </li>
            <li>
              <Link href="/contact" className="underline-offset-2 hover:underline">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/privacy-policy" className="underline-offset-2 hover:underline">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="underline-offset-2 hover:underline">
                Terms of Use
              </Link>
            </li>
            <li>
              <Link href="/admin" className="underline-offset-2 hover:underline">
                Admin
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
