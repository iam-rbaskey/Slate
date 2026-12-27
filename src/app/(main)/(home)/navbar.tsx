import Image from 'next/image';
import Link from 'next/link';

import { SearchInput } from './search-input';

export const Navbar = () => {
  return (
    <nav className="flex size-full items-center justify-between gap-3 sm:gap-6">
      <Link href="/" aria-label="Slate Home" className="shrink-0 transition-opacity hover:opacity-75">
        <div className="flex shrink-0 items-center gap-3">
          <Image src="/slate_logo.png" alt="Slate Logo" width={36} height={36} className="rounded-md" priority />

          <h3 className="hidden text-2xl font-extrabold text-indigo-600 md:block">SLATE</h3>
        </div>
      </Link>

      <SearchInput />

      <span className="hidden shrink-0 text-xs font-semibold tracking-wide text-muted-foreground sm:block">BASKEYS Studio</span>
    </nav>
  );
};
