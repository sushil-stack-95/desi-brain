import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_META } from '@/lib/siteConfig';

export const metadata: Metadata = {
  title: 'Contact & Support',
  description: `Contact ${SITE_META.name} for bug reports, Play Store support, or tournament feedback.`,
  alternates: { canonical: '/contact/' },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#f6efe4] text-[#2b1d12]">
      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link href="/" className="text-xs font-bold underline">
          ← Back to {SITE_META.shortName}
        </Link>
        <article className="mt-4 space-y-4 rounded-3xl border border-[#dcc7aa] bg-[#fffaf2] p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold">Contact &amp; Support</h1>
          <p className="text-sm leading-relaxed text-[#74563c]">
            Have feedback on game rules, online rooms, or the Android app? Reach out anytime at{' '}
            <a href={`mailto:${SITE_META.supportEmail}`} className="font-bold text-[#9b441b] underline">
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
