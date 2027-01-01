'use client';

import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download } from 'lucide-react';

interface Props {
  compact?: boolean;
  className?: string;
}

export function ApkDownloadButton({ compact = false, className = '' }: Props) {
  const [isNative, setIsNative] = useState(false);

  useEffect(() => {
    setIsNative(Capacitor.isNativePlatform());
  }, []);

  // Play Store policy: never display direct sideload APK links inside the Android app itself
  if (isNative) return null;

  if (compact) {
    return (
      <a
        href="/downloads/desi-arena.apk"
        download="Desi-Arena.apk"
        title="Download Android APK"
        className={`inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-300 transition hover:bg-emerald-500/30 ${className}`}
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">APK</span>
      </a>
    );
  }

  return (
    <a
      href="/downloads/desi-arena.apk"
      download="Desi-Arena.apk"
      className={`inline-flex items-center gap-2 rounded-xl border border-amber-300/35 bg-white/10 px-4 py-2.5 text-sm font-extrabold text-amber-100 shadow-lg transition hover:bg-white/15 ${className}`}
    >
      <Download className="h-4 w-4 text-emerald-400" />
      <span>Download Android APK</span>
    </a>
  );
}
