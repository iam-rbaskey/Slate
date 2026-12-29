'use client';

import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import * as React from 'react';

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface ThemedSelectOption {
  value: string;
  label: string;
  style?: React.CSSProperties;
}

interface ThemedSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: ThemedSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  contentClassName?: string;
  align?: 'start' | 'center' | 'end';
  disabled?: boolean;
}

export const ThemedSelect = ({
  value,
  onValueChange,
  options,
  placeholder = 'Select…',
  ariaLabel,
  className,
  contentClassName,
  align = 'start',
  disabled = false,
}: ThemedSelectProps) => {
  const selected = options.find((opt) => opt.value === value);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          aria-label={ariaLabel}
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            'flex h-10 w-full items-center justify-between gap-2 rounded-[11px] bg-[var(--control-bg)] px-3.5 text-left text-[15px] font-medium text-[var(--ws-text)] transition-colors duration-150 hover:bg-[var(--control-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7272AB]/35 disabled:pointer-events-none disabled:opacity-45',
            className,
          )}
        >
          <span className="truncate" style={selected?.style}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDownIcon className="size-4 shrink-0 opacity-55" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className={cn('max-h-80 min-w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto p-1.5', contentClassName)}
      >
        {options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <DropdownMenuItem
              key={opt.value}
              onSelect={() => onValueChange(opt.value)}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2 rounded-[9px] px-3 py-2 text-[15px]',
                isSelected && 'bg-[var(--accent-soft)] font-semibold text-[var(--ws-text)] focus:bg-[#7272AB] focus:text-[#FCFCFC]',
              )}
            >
              <span className="truncate" style={opt.style}>
                {opt.label}
              </span>
              {isSelected && <CheckIcon className="size-4 shrink-0" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
