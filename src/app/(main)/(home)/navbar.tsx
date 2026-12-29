'use client';

import { Outfit } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';

import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';

import { SearchInput } from './search-input';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['700'],
});

export const Navbar = () => {
  return (
    <nav className="flex size-full items-center justify-between gap-3 sm:gap-6">
      <Link href="/" aria-label="Slate Home" className="shrink-0 transition-opacity duration-150 hover:opacity-80">
        <div className="flex shrink-0 items-center gap-2.5">
          <Image src="/slate_logo.png" alt="Slate Logo" width={36} height={36} className="rounded-[10px]" priority />
          <div className="hidden flex-col leading-none sm:flex">
            <span className={cn(outfit.className, 'text-[30px] font-bold tracking-tight text-[var(--ws-text)]')}>Slate</span>
            <span className="mt-0.5 text-[10px] font-medium tracking-wider text-[var(--ws-text-muted)]">By BASKEYS Studio</span>
          </div>
        </div>
      </Link>

      <SearchInput />

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="hidden h-8 shrink-0 items-center gap-2 rounded-[10px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] px-2.5 text-xs font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:border-[#7272AB]/50 hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)] sm:inline-flex"
        >
          <span>Quick Jump</span>
          <kbd className="rounded-[6px] border border-[var(--ws-border)] bg-[var(--ws-surface)] px-1.5 py-px font-mono text-[10px] text-[var(--ws-text-muted)]">
            ⌘K
          </kbd>
        </button>

        <ThemeToggle compact className="sm:hidden" />
        <ThemeToggle className="hidden sm:inline-flex" />
      </div>
    </nav>
  );
};
