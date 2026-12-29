'use client';

import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'slate:theme';
const THEME_EVENT = 'slate:theme-change';
const SELECTION_KEY = 'slate:selection-color';
const SELECTION_EVENT = 'slate:selection-change';
export const DEFAULT_SELECTION_COLOR = '#7272AB';

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

export function applySelectionColor(hex: string): void {
  if (typeof document === 'undefined') return;
  const rgb = hexToRgb(hex) ?? hexToRgb(DEFAULT_SELECTION_COLOR)!;
  const root = document.documentElement;
  root.style.setProperty('--doc-selection-bg', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.34)`);
  root.style.setProperty('--doc-selection-solid', `#${((1 << 24) + (rgb.r << 16) + (rgb.g << 8) + rgb.b).toString(16).slice(1)}`);
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  root.style.setProperty('--doc-selection-fg', luminance > 0.6 ? '#000000' : '#111111');
}

export function getSelectionColor(): string {
  if (typeof window === 'undefined') return DEFAULT_SELECTION_COLOR;
  try {
    const raw = window.localStorage.getItem(SELECTION_KEY);
    if (raw && /^#[0-9a-fA-F]{3,6}$/.test(raw)) return raw;
  } catch {
    // Ignore storage read errors.
  }
  return DEFAULT_SELECTION_COLOR;
}

export function setSelectionColor(hex: string): void {
  if (typeof window === 'undefined') return;
  const normalized = /^#[0-9a-fA-F]{3,6}$/.test(hex.trim()) ? hex.trim() : DEFAULT_SELECTION_COLOR;
  try {
    window.localStorage.setItem(SELECTION_KEY, normalized);
  } catch {
    // Ignore storage write errors.
  }
  applySelectionColor(normalized);
  window.dispatchEvent(new CustomEvent<string>(SELECTION_EVENT, { detail: normalized }));
}

export function useSelectionColor(): [string, (hex: string) => void] {
  const [color, setColor] = useState<string>(DEFAULT_SELECTION_COLOR);

  useEffect(() => {
    setColor(getSelectionColor());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (typeof detail === 'string') setColor(detail);
    };
    window.addEventListener(SELECTION_EVENT, onChange);
    return () => window.removeEventListener(SELECTION_EVENT, onChange);
  }, []);

  return [color, setSelectionColor];
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') return getSystemDark() ? 'dark' : 'light';
  return mode;
}

export function getThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage read errors.
  }
  return 'system';
}

export function getSavedTheme(): 'light' | 'dark' {
  return resolveTheme(getThemeMode());
}

function applyResolvedClass(resolved: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  document.documentElement.style.colorScheme = resolved;
}

export function setThemeMode(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Ignore storage write errors.
  }
  applyResolvedClass(resolveTheme(mode));
  window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: mode }));
}

export function applyTheme(theme: 'light' | 'dark'): void {
  setThemeMode(theme);
}

export function toggleTheme(): 'light' | 'dark' {
  const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  setThemeMode(next);
  return next;
}

export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setMode] = useState<ThemeMode>('system');

  useEffect(() => {
    setMode(getThemeMode());

    const handleChange = (e: Event) => {
      const detail = (e as CustomEvent<ThemeMode>).detail;
      if (detail === 'light' || detail === 'dark' || detail === 'system') {
        setMode(detail);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) {
        const next = getThemeMode();
        setMode(next);
        applyResolvedClass(resolveTheme(next));
      }
    };

    window.addEventListener(THEME_EVENT, handleChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, handleChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return [mode, setThemeMode];
}

export const AppBootstrap = () => {
  useEffect(() => {
    const sync = () => {
      applyResolvedClass(resolveTheme(getThemeMode()));
      applySelectionColor(getSelectionColor());
    };
    sync();

    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      if (getThemeMode() === 'system') sync();
    };
    mq?.addEventListener?.('change', onSystemChange);

    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration failures on restricted origins.
      });
    }

    return () => {
      mq?.removeEventListener?.('change', onSystemChange);
    };
  }, []);

  return null;
};
