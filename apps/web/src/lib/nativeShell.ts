'use client';

import { useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ThemeId } from './themes';

const STATUS_BG: Record<ThemeId, string> = {
  wooden: '#f6efe4',
  brass: '#17130d',
  marble: '#eef2f5',
  terracotta: '#fbf1ec',
  dark: '#0b0d12',
};

export function useAndroidShell(
  themeId: ThemeId,
  showRules: boolean,
  onCloseRules: () => void,
) {
  // Sync Android StatusBar colors with active Modern Heritage theme
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const isDark = themeId === 'brass' || themeId === 'dark';
    void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
    void StatusBar.setBackgroundColor({ color: STATUS_BG[themeId] }).catch(() => {});
  }, [themeId]);

  // Handle Android hardware Back button cleanly
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (showRules) {
        onCloseRules();
      } else if (canGoBack) {
        window.history.back();
      } else {
        void CapApp.minimizeApp();
      }
    });
    return () => {
      void handle.then((listener) => listener.remove());
    };
  }, [showRules, onCloseRules]);
}
