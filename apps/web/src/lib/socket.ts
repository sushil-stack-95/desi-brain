'use client';

import { io, type Socket } from 'socket.io-client';
import type { GameKey } from '@desi-race/game-engine';

const DEFAULT_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4005';

const SERVER_URL_STORAGE_KEY = 'desi_race_server_url_v1';

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(SERVER_URL_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_URL;
}

export function setApiBaseUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    window.localStorage.setItem(SERVER_URL_STORAGE_KEY, cleaned);
  } else {
    window.localStorage.removeItem(SERVER_URL_STORAGE_KEY);
  }
}

export function connectGameSocket(gameKey: GameKey): Socket {
  return io(`${getApiBaseUrl()}/${gameKey}`, {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnectionAttempts: 3,
    timeout: 4000,
  });
}
