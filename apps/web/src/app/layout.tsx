import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kaudi & Chaupar — Desi Race & Dice Hub',
  description:
    'Lightweight 2-6 player Indian race & dice games hub: Custom Ludo, Ashta Chamma, and Moksha Patam.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#2B1810',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-amber-500/30">
        {children}
      </body>
    </html>
  );
}
