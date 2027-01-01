'use client';

import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeMobile(): boolean {
  return Capacitor.isNativePlatform();
}

export async function registerBackButtonHandler(onBack: () => boolean): Promise<() => void> {
  if (!isNativeMobile()) return () => {};
  const handle = await App.addListener('backButton', ({ canGoBack }) => {
    const handled = onBack();
    if (!handled) {
      if (canGoBack) {
        window.history.back();
      } else {
        void App.minimizeApp();
      }
    }
  });
  return () => {
    void handle.remove();
  };
}

export async function initMobileStatusBar(): Promise<void> {
  if (!isNativeMobile()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#1C120C' });
  } catch {
    // Ignore on platforms where StatusBar API is unavailable
  }
}

export async function triggerNativeImpact(
  style: 'light' | 'medium' | 'heavy' = 'medium',
): Promise<void> {
  if (!isNativeMobile()) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(style === 'heavy' ? [25, 25, 40] : style === 'light' ? 10 : 18);
    }
    return;
  }
  try {
    const map = {
      light: ImpactStyle.Light,
      medium: ImpactStyle.Medium,
      heavy: ImpactStyle.Heavy,
    };
    await Haptics.impact({ style: map[style] });
  } catch {
    // Non-fatal
  }
}

export async function triggerNativeSuccess(): Promise<void> {
  if (!isNativeMobile()) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([35, 30, 60]);
    }
    return;
  }
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    // Non-fatal
  }
}

export async function shareRoomInvite(roomCode: string, gameTitle: string): Promise<'shared' | 'copied'> {
  const message = `Aao ${gameTitle} khelte hain! Desi Arena room code: ${roomCode}`;
  const url = typeof window !== 'undefined' ? `${window.location.origin}/dice/?room=${roomCode}` : '';

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title: 'Desi Arena Race & Dice Invite', text: message, url });
      return 'shared';
    } catch {
      // Fallback to clipboard below
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(`${message} ${url}`.trim());
  }
  return 'copied';
}

export function buildWhatsAppInviteUrl(roomCode: string, gameTitle: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const text = encodeURIComponent(
    `Aao ${gameTitle} khelte hain! Mera room code hai: *${roomCode}* ${origin ? `(${origin}/dice/?room=${roomCode})` : ''}`,
  );
  return `https://wa.me/?text=${text}`;
}
