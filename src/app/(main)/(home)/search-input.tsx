'use client';

import { SearchIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
    <div className="flex min-w-0 flex-1 items-center justify-center">
      <form onSubmit={handleSubmit} className="relative w-full max-w-[560px]">
        <Input
          type="search"
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search documents…"
          aria-label="Search documents"
          className="h-9 w-full rounded-[11px] border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] pl-9 pr-9 text-[16px] text-[var(--ws-text)] shadow-none placeholder:text-[var(--ws-text-muted)] focus-visible:border-[#7272AB] focus-visible:ring-2 focus-visible:ring-[#7272AB]/20 sm:text-[13px]"
        />

        <Button
          type="submit"
          variant="ghost"
          size="icon"
          aria-label="Search"
          className="absolute left-0.5 top-1/2 size-8 -translate-y-1/2 rounded-[9px] text-[var(--ws-text-muted)] hover:bg-transparent hover:text-[var(--ws-text)]"
        >
          <SearchIcon className="size-3.5" />
        </Button>

        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Clear search"
            onClick={handleClear}
            className="absolute right-0.5 top-1/2 size-8 -translate-y-1/2 rounded-[9px] text-[var(--ws-text-muted)] hover:bg-transparent hover:text-[var(--ws-text)]"
          >
            <XIcon className="size-3.5" />
          </Button>
        )}
      </form>
    </div>
  );
};
