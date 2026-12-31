'use client';

import { SearchIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useSearchParam } from '@/hooks/use-search-param';

export const SearchInput = () => {
  const [search, setSearch] = useSearchParam();
  const [value, setValue] = useState(search);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(search);
  }, [search]);

  const handleClear = () => {
    setValue('');
    void setSearch('');
    inputRef.current?.blur();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void setSearch(value);
    inputRef.current?.blur();
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full sm:w-64 lg:w-72">
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--ws-text-muted)]" />

      <input
        type="search"
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search documents"
        aria-label="Search documents"
        className="h-9 w-full rounded-[10px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] pl-9 pr-8 text-[16px] text-[var(--ws-text)] outline-none transition-colors duration-150 placeholder:text-[var(--ws-text-muted)] hover:border-[var(--ws-border-strong)] focus:border-[#7272AB] focus:bg-transparent focus:ring-2 focus:ring-[#7272AB]/15 sm:text-[13px]"
      />

      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={handleClear}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[6px] p-1 text-[var(--ws-text-muted)] transition-colors hover:text-[var(--ws-text)]"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </form>
  );
};
