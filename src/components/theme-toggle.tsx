'use client';

import { MoonIcon, SunIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { resolveTheme, useThemeMode } from '@/components/app-bootstrap';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
}

export const ThemeToggle = ({ className, compact = false }: ThemeToggleProps) => {
  const [mode, setMode] = useThemeMode();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(resolveTheme(mode) === 'dark');
  }, [mode]);

  const handleToggle = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    setMode(nextDark ? 'dark' : 'light');
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Dark mode (click for Light)' : 'Light mode (click for Dark)'}
      onClick={handleToggle}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full bg-[var(--control-bg)] p-1 transition-colors duration-200 hover:bg-[var(--control-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7272AB]/40',
        compact ? 'h-9 w-[66px]' : 'h-10 w-[74px]',
        className,
      )}
    >
      {/* Background icons */}
      <span className="pointer-events-none flex w-full items-center justify-between px-1.5 text-[var(--ws-text-muted)]">
        <SunIcon className={cn(compact ? 'size-3.5' : 'size-4', !isDark && 'opacity-0')} />
        <MoonIcon className={cn(compact ? 'size-3.5' : 'size-4', isDark && 'opacity-0')} />
      </span>

      {/* Animated sliding thumb */}
      <span
        aria-hidden="true"
        style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        className={cn(
          'absolute top-1 flex items-center justify-center rounded-full shadow-sm transition-transform duration-300',
          compact ? 'size-7' : 'size-8',
          isDark ? 'bg-[#7272AB] text-[#FCFCFC]' : 'bg-[#FCFCFC] text-[#7272AB]',
          isDark ? (compact ? 'translate-x-[30px]' : 'translate-x-[34px]') : 'translate-x-0',
        )}
      >
        {isDark ? (
          <MoonIcon className={cn(compact ? 'size-3.5' : 'size-4', 'transition-transform duration-300')} />
        ) : (
          <SunIcon className={cn(compact ? 'size-3.5' : 'size-4', 'transition-transform duration-300')} />
        )}
      </span>
    </button>
  );
};
