'use client';

import { triggerNativeImpact, triggerNativeSuccess } from './mobile';

/**
 * Lightweight zero-asset Desi ASMR Synthesizer using Web Audio API
 * paired with Capacitor native Haptics (with Web Vibration fallback).
 */
class DesiAsmrAudio {
  private ctx: AudioContext | null = null;
  public sfxEnabled = true;
  public hapticsEnabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.sfxEnabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public vibrate(pattern: number | number[]): void {
    if (!this.hapticsEnabled) return;
    if (Array.isArray(pattern)) {
      void triggerNativeImpact(pattern.length >= 3 ? 'heavy' : 'medium');
    } else {
      void triggerNativeImpact(pattern <= 15 ? 'light' : 'medium');
    }
  }

  /** Wooden goti "thak" on the board */
  public playWoodThak(): void {
    const ctx = this.ensureContext();
    this.vibrate(14);
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Kaudi shell clatter / dice rattle */
  public playKaudiRattle(): void {
    const ctx = this.ensureContext();
    this.vibrate([12, 24, 15]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const clicks = [0, 0.045, 0.095, 0.145];
    clicks.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100 + idx * 180, now + offset);
      osc.frequency.exponentialRampToValueAtTime(420, now + offset + 0.035);
      gain.gain.setValueAtTime(0.14, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.045);
    });
  }

  /** Subtle dholak + ghungroo beat on capture or ladder climb */
  public playDholakGhungroo(): void {
    const ctx = this.ensureContext();
    this.vibrate([25, 30, 40]);
    if (!ctx) return;

    const now = ctx.currentTime;
    // Dholak bass thump
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(160, now);
    bass.frequency.exponentialRampToValueAtTime(58, now + 0.18);
    bassGain.gain.setValueAtTime(0.35, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    bass.connect(bassGain);
    bassGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.22);

    // Ghungroo shimmer
    [1760, 2217, 2637].forEach((freq, i) => {
      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq, now + 0.03 + i * 0.025);
      bellGain.gain.setValueAtTime(0.07, now + 0.03 + i * 0.025);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25 + i * 0.03);
      bell.connect(bellGain);
      bellGain.connect(ctx.destination);
      bell.start(now + 0.03 + i * 0.025);
      bell.stop(now + 0.29 + i * 0.03);
    });
  }

  /** Celebratory chord when a goti reaches home or a player wins */
  public playVictoryChime(): void {
    const ctx = this.ensureContext();
    if (this.hapticsEnabled) void triggerNativeSuccess();
    if (!ctx) return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.16, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.48);
    });
  }
}

export const desiAudio = new DesiAsmrAudio();
