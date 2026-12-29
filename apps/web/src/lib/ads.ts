'use client';

import { isNativeMobile } from './mobile';

const INTERSTITIAL_COOLDOWN_MS = 180_000; // 3 minutes frequency cap
let lastInterstitialAt = 0;
let completedMatchesSinceAd = 0;

export interface AdResult {
  rewarded: boolean;
  provider: 'admob_native' | 'web_preview';
}

/**
 * Abstraction layer for AdMob Rewarded & Interstitial ads.
 * Integrates with @capacitor-community/admob on Android builds while providing
 * deterministic preview behavior on web.
 */
export async function showRewardedAd(placement: string): Promise<AdResult> {
  if (isNativeMobile()) {
    const maybeAdMob = (window as unknown as { Capacitor?: { Plugins?: { AdMob?: unknown } } })
      ?.Capacitor?.Plugins?.AdMob as
      | { showRewardVideoAd?: () => Promise<{ type?: string; amount?: number }> }
      | undefined;

    if (maybeAdMob?.showRewardVideoAd) {
      try {
        await maybeAdMob.showRewardVideoAd();
        return { rewarded: true, provider: 'admob_native' };
      } catch {
        return { rewarded: false, provider: 'admob_native' };
      }
    }
  }

  // Web / offline QA preview simulation
  await new Promise((resolve) => setTimeout(resolve, 900));
  void placement;
  return { rewarded: true, provider: 'web_preview' };
}

export async function maybeShowPostMatchInterstitial(): Promise<boolean> {
  completedMatchesSinceAd += 1;
  const now = Date.now();
  if (completedMatchesSinceAd < 2 || now - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) {
    return false;
  }

  lastInterstitialAt = now;
  completedMatchesSinceAd = 0;

  if (isNativeMobile()) {
    const maybeAdMob = (window as unknown as { Capacitor?: { Plugins?: { AdMob?: unknown } } })
      ?.Capacitor?.Plugins?.AdMob as { showInterstitial?: () => Promise<void> } | undefined;
    if (maybeAdMob?.showInterstitial) {
      try {
        await maybeAdMob.showInterstitial();
        return true;
      } catch {
        return false;
      }
    }
  }

  return false;
}
