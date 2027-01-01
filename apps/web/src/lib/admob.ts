import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

// Google's official Android test ad unit IDs by default; override via NEXT_PUBLIC_ADMOB_* env vars for production
export const ADMOB_IDS = {
  banner: process.env.NEXT_PUBLIC_ADMOB_BANNER_ID ?? 'ca-app-pub-3940256099942544/6300978111',
  interstitial:
    process.env.NEXT_PUBLIC_ADMOB_INTERSTITIAL_ID ?? 'ca-app-pub-3940256099942544/1033173712',
  rewarded: process.env.NEXT_PUBLIC_ADMOB_REWARDED_ID ?? 'ca-app-pub-3940256099942544/5224354917',
};

const INTERSTITIAL_COOLDOWN_MS = 120_000;

class AdMobManager {
  private initialized = false;
  private adsRemoved = false;
  private lastInterstitialAt = 0;

  setAdsRemoved(removed: boolean): void {
    this.adsRemoved = removed;
    if (removed) void this.hideBanner();
  }

  async initialize(): Promise<void> {
    if (this.initialized || !Capacitor.isNativePlatform()) return;
    try {
      await AdMob.initialize({ initializeForTesting: !process.env.NEXT_PUBLIC_ADMOB_BANNER_ID });
      this.initialized = true;
    } catch {
      // ignore on unsupported platforms
    }
  }

  async showBanner(): Promise<void> {
    if (this.adsRemoved || !Capacitor.isNativePlatform()) return;
    await this.initialize();
    try {
      await AdMob.showBanner({
        adId: ADMOB_IDS.banner,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
      });
    } catch {
      // ignore ad load error
    }
  }

  async hideBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await AdMob.hideBanner();
    } catch {
      // ignore
    }
  }

  async showCappedInterstitial(): Promise<void> {
    if (this.adsRemoved || !Capacitor.isNativePlatform()) return;
    const now = Date.now();
    if (now - this.lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return;
    await this.initialize();
    try {
      await AdMob.prepareInterstitial({ adId: ADMOB_IDS.interstitial });
      await AdMob.showInterstitial();
      this.lastInterstitialAt = Date.now();
    } catch {
      // ignore
    }
  }

  async showRewardedAd(onReward: () => void): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      onReward();
      return;
    }
    await this.initialize();
    try {
      await AdMob.prepareRewardVideoAd({ adId: ADMOB_IDS.rewarded });
      let rewarded = false;
      const rSub = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        rewarded = true;
      });
      const dSub = await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
        void rSub.remove();
        void dSub.remove();
        if (rewarded) onReward();
      });
      await AdMob.showRewardVideoAd();
    } catch {
      // Fail open on dev/no-fill if desired or let caller handle
    }
  }
}

export const adMobManager = new AdMobManager();
