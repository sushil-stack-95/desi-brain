'use client';

import type { GameKey as RaceGameKey } from '@desi-brain/race-engine';
import { io, type Socket } from 'socket.io-client';

const API_URL_STORAGE_KEY = 'desi_brain_api_url';
const DEFAULT_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export function getRaceApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(API_URL_STORAGE_KEY);
    if (saved) return saved;
  }
  return DEFAULT_API_URL;
}

export function setRaceApiBaseUrl(url: string): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(API_URL_STORAGE_KEY, url.trim());
  }
}

export function connectRaceSocket(gameKey: RaceGameKey): Socket {
  const baseUrl = getRaceApiBaseUrl().replace(/\/+$/, '');
  const namespace =
    gameKey === 'ludo'
      ? '/ludo'
      : gameKey === 'ashta'
        ? '/ashta'
        : gameKey === 'pachisi'
          ? '/pachisi'
          : gameKey === 'moksha'
            ? '/moksha'
            : '/vimaanam';

  return io(`${baseUrl}${namespace}`, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 800,
    timeout: 6000,
  });
}
