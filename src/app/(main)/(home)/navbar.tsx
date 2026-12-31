'use client';

import { MenuIcon } from 'lucide-react';
import { Outfit } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';

import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';

import type { WorkspaceView } from './documents-table';
import { SearchInput } from './search-input';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['700'],
});

interface NavbarProps {
  activeView: WorkspaceView;
  activeFolder: string;
  searchQuery: string;
  onOpenMobileNav: () => void;
}

export const Navbar = ({ activeView, activeFolder, searchQuery, onOpenMobileNav }: NavbarProps) => {
  const heading = activeFolder
    ? activeFolder
    : activeView === 'starred'
      ? 'Starred'
      : activeView === 'trash'
        ? 'Trash'
        : searchQuery
          ? `Results for “${searchQuery}”`
          : 'Documents';

  return (
    <header className="glass-chrome sticky top-0 z-20 border-b border-[var(--ws-border)] px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-8 md:h-16 md:py-0 lg:px-10">
      <div className="flex h-full flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6">
        {/* Top row on mobile: Menu + Brand + Theme toggle; Desktop: clean page title */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={onOpenMobileNav}
              className="-ml-1.5 rounded-[9px] p-1.5 text-[var(--ws-text-secondary)] transition-colors hover:bg-[var(--ws-surface-subtle)] hover:text-[var(--ws-text)] md:hidden"
            >
              <MenuIcon className="size-5" />
            </button>

            <Link href="/" aria-label="Slate Home" className="flex items-center gap-2 md:hidden">
              <Image src="/slate_logo.png" alt="Slate Logo" width={26} height={26} className="rounded-[7px]" priority />
              <span className={cn(outfit.className, 'text-[20px] font-bold tracking-tight text-[var(--ws-text)]')}>Slate</span>
            </Link>

            <h1 className="sr-only truncate text-[20px] font-semibold tracking-[-0.02em] text-[var(--ws-text)] md:not-sr-only md:block">
              {heading}
            </h1>
          </div>

          <ThemeToggle compact className="md:hidden" />
        </div>

        {/* Right utilities on desktop; full-width search row on mobile */}
        <div className="flex items-center gap-2.5">
          <SearchInput />

          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
            className="hidden h-9 shrink-0 items-center gap-2 rounded-[10px] border border-[var(--ws-border)] bg-transparent px-3 text-[12.5px] font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:border-[var(--ws-border-strong)] hover:bg-[var(--ws-surface-subtle)] hover:text-[var(--ws-text)] sm:inline-flex"
          >
            <span>Quick jump</span>
            <kbd className="font-mono text-[10.5px] text-[var(--ws-text-muted)]">⌘K</kbd>
          </button>
        </div>
      </div>
    </header>
  );
};
