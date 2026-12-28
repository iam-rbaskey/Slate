'use client';

import { MoonIcon } from 'lucide-react';
import { Outfit, Space_Grotesk } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';

import { toggleTheme } from '@/components/app-bootstrap';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { SearchInput } from './search-input';

const spaceGrotesk = Outfit({
  subsets: ['latin'],
  weight: ['700'],
});

export const Navbar = () => {
  return (
    <nav className="flex size-full items-center justify-between gap-3 sm:gap-6">
      <Link href="/" aria-label="Slate Home" className="shrink-0 transition-opacity hover:opacity-80">
        <div className="flex shrink-0 items-center gap-2.5">
          <Image src="/slate_logo.png" alt="Slate Logo" width={36} height={36} className="rounded-md" priority />
          <div className="hidden flex-col leading-none sm:flex">
            <span className={cn(spaceGrotesk.className, 'text-[32px] font-bold tracking-tight text-slate-900 dark:text-white')}>Slate</span>
            <span className="mt-0.5 text-[10px] font-medium tracking-wide text-slate-500 dark:text-slate-400">By BASKEYS Studio</span>
          </div>
        </div>
      </Link>

      <SearchInput />

      <div className="flex shrink-0 items-center gap-2">
        <Button type="button" variant="ghost" size="icon" aria-label="Toggle dark mode" onClick={() => toggleTheme()}>
          <MoonIcon className="size-4" />
        </Button>
      </div>
    </nav>
  );
};
