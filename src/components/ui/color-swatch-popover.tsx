'use client';

import { ChevronDownIcon, PipetteIcon, RotateCcwIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const TEXT_COLORS = [
  '#000000',
  '#2F2F2F',
  '#525252',
  '#737373',
  '#7272AB',
  '#7899D4',
  '#1D4ED8',
  '#0F766E',
  '#15803D',
  '#B45309',
  '#B91C1C',
  '#7E22CE',
];

const HIGHLIGHT_COLORS = [
  { label: 'None', value: '' },
  { label: 'Yellow', value: '#FEF08A' },
  { label: 'Sky', value: '#DBEAFE' },
  { label: 'Lavender', value: '#E4E4F5' },
  { label: 'Mint', value: '#DCFCE7' },
  { label: 'Peach', value: '#FFEDD5' },
  { label: 'Rose', value: '#FFE4E6' },
  { label: 'Gray', value: '#E5E5E5' },
];

const SELECTION_COLORS = ['#7272AB', '#7899D4', '#2563EB', '#0D9488', '#16A34A', '#CA8A04', '#EA580C', '#DC2626', '#9333EA', '#475569'];

interface ColorSwatchPickerProps {
  label: string;
  value: string;
  mode: 'text' | 'highlight' | 'selection';
  onChange: (color: string) => void;
  onReset?: () => void;
}

export const ColorSwatchPicker = ({ label, value, mode, onChange, onReset }: ColorSwatchPickerProps) => {
  const [customHex, setCustomHex] = useState(value || '#7272AB');

  useEffect(() => {
    if (value) setCustomHex(value);
  }, [value]);

  const applyCustom = () => {
    let trimmed = customHex.trim();
    if (!trimmed.startsWith('#')) trimmed = `#${trimmed}`;
    if (/^#[0-9A-Fa-f]{3}$|^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
      onChange(trimmed.toUpperCase());
    }
  };

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          className="flex h-10 w-full items-center justify-between gap-2 rounded-[11px] bg-[var(--control-bg)] px-3.5 text-[15px] font-medium text-[var(--ws-text)] transition-colors duration-150 hover:bg-[var(--control-hover)]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span
              className="size-4 shrink-0 rounded-[5px] border border-[var(--ws-border-strong)]"
              style={{
                backgroundColor: value || (mode === 'text' ? '#111111' : mode === 'selection' ? '#7272AB' : 'transparent'),
              }}
            />
            <span className="truncate">{label}</span>
          </span>
          <ChevronDownIcon className="size-4 shrink-0 opacity-55" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 space-y-3 p-3.5">
        {mode === 'text' && (
          <div className="grid grid-cols-6 gap-2">
            {TEXT_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Color ${hex}`}
                onClick={() => onChange(hex)}
                className={cn(
                  'size-7 rounded-[7px] border border-[var(--ws-border-strong)] transition-transform duration-100 hover:scale-110',
                  value.toLowerCase() === hex.toLowerCase() && 'ring-2 ring-[#7272AB] ring-offset-1',
                )}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        )}

        {mode === 'highlight' && (
          <div className="grid grid-cols-4 gap-2">
            {HIGHLIGHT_COLORS.map((item) => (
              <button
                key={item.label}
                type="button"
                title={item.label}
                aria-label={`Highlight ${item.label}`}
                onClick={() => onChange(item.value)}
                className={cn(
                  'flex h-8 items-center justify-center rounded-[7px] border border-[var(--ws-border-strong)] text-[12px] font-medium text-[#111111] transition-transform duration-100 hover:scale-105',
                  !item.value && 'bg-[var(--ws-surface-subtle)] text-[var(--ws-text-muted)]',
                  value.toLowerCase() === item.value.toLowerCase() && 'ring-2 ring-[#7272AB]',
                )}
                style={item.value ? { backgroundColor: item.value } : undefined}
              >
                {!item.value ? 'Off' : ''}
              </button>
            ))}
          </div>
        )}

        {mode === 'selection' && (
          <div className="grid grid-cols-5 gap-2">
            {SELECTION_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Selection color ${hex}`}
                onClick={() => onChange(hex)}
                className={cn(
                  'h-7 rounded-[7px] border border-[var(--ws-border-strong)] transition-transform duration-100 hover:scale-110',
                  value.toLowerCase() === hex.toLowerCase() && 'ring-2 ring-[#7272AB] ring-offset-1',
                )}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        )}

        {/* Custom color picker + Hex code input */}
        <div className="flex items-center gap-2 border-t border-[var(--ws-border)] pt-2.5">
          <label
            title="Pick any color"
            className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[9px] bg-[var(--control-bg)] text-[var(--ws-text-secondary)] hover:bg-[var(--control-hover)]"
          >
            <PipetteIcon className="size-4" />
            <input
              type="color"
              aria-label="Custom color picker"
              value={/^#[0-9A-Fa-f]{6}$/.test(customHex) ? customHex : '#7272AB'}
              onChange={(e) => {
                setCustomHex(e.target.value.toUpperCase());
                onChange(e.target.value.toUpperCase());
              }}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
          <input
            type="text"
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
            placeholder="#7272AB"
            aria-label="Custom hex color"
            className="h-9 min-w-0 flex-1 rounded-[9px] bg-[var(--control-bg)] px-2.5 font-mono text-[13.5px] text-[var(--ws-text)] focus:outline-none focus:ring-2 focus:ring-[#7272AB]/30"
          />
          <button
            type="button"
            onClick={applyCustom}
            className="h-9 shrink-0 rounded-[9px] bg-[#7272AB] px-3 text-[13.5px] font-medium text-[#FCFCFC] hover:opacity-90"
          >
            Apply
          </button>
        </div>

        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-medium text-[var(--ws-text-muted)] hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]"
          >
            <RotateCcwIcon className="size-3.5" /> Reset default
          </button>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
