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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
  };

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
      <form onSubmit={handleSubmit} className="relative w-full max-w-[720px]">
        <Input
          type="search"
          ref={inputRef}
          value={value}
          onChange={handleChange}
          placeholder="Search"
          aria-label="Search documents"
          className="h-10 w-full rounded-full border-none bg-[#f0f4f8] pl-10 pr-10 placeholder:text-neutral-800 focus:bg-white focus-visible:shadow-[0_1px_1px_0_rgba(65,_69,_73,_0.3),_0_1px_3px_1px_rgba(65,_69,_73,_0.15)] focus-visible:ring-0 sm:h-[48px] sm:px-14 md:text-base"
        />

        <Button
          type="submit"
          variant="ghost"
          size="icon"
          aria-label="Search"
          className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full sm:left-3 [&_svg]:size-4 sm:[&_svg]:size-5"
        >
          <SearchIcon />
        </Button>

        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Clear search"
            onClick={handleClear}
            className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full sm:right-3 [&_svg]:size-4 sm:[&_svg]:size-5"
          >
            <XIcon />
          </Button>
        )}
      </form>
    </div>
  );
};
