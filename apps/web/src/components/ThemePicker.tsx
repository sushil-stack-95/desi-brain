'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { BOARD_THEMES, type BoardTheme, type ThemeId } from '@/lib/themes';

interface Props {
  themeId: ThemeId;
  theme: BoardTheme;
  onChange: (id: ThemeId) => void;
}

export function ThemePicker({ themeId, theme, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Board theme"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold shadow-xs transition-all hover:opacity-90 ${theme.cardBg} ${theme.cardBorder} ${theme.textPrimary}`}
      >
        <Palette className="h-3.5 w-3.5 opacity-80" />
        <span
          className="h-3 w-3 rounded-full border border-white/30"
          style={{ backgroundColor: theme.boardSurface }}
        />
        <span>{theme.label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select board theme"
          className={`absolute right-0 z-50 mt-2 w-52 rounded-2xl border p-1.5 shadow-2xl ${theme.cardBg} ${theme.cardBorder} ${theme.textPrimary}`}
        >
          {Object.values(BOARD_THEMES).map((th) => {
            const active = th.id === themeId;
            return (
              <button
                key={th.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(th.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-colors ${
                  active ? theme.accent : 'hover:bg-black/10 dark:hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex -space-x-1">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/25"
                      style={{ backgroundColor: th.boardSurface }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/25"
                      style={{ backgroundColor: th.p2Color }}
                    />
                  </span>
                  <span>{th.label}</span>
                </span>
                {active && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
