'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(typeof navigator !== 'undefined' ? !navigator.onLine : false);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-3 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-400/50 bg-[#1B100A]/95 px-4 py-2 text-xs font-bold text-amber-100 shadow-lg backdrop-blur"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>You are offline — Pass &amp; Play and AI Bots still work!</span>
    </div>
  );
}
