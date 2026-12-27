'use client';

import { useState } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

interface SymbolsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SYMBOLS: { char: string; name: string }[] = [
  { char: '©', name: 'copyright' },
  { char: '®', name: 'registered' },
  { char: '™', name: 'trademark' },
  { char: '§', name: 'section' },
  { char: '¶', name: 'pilcrow paragraph' },
  { char: '•', name: 'bullet' },
  { char: '–', name: 'en dash' },
  { char: '—', name: 'em dash' },
  { char: '…', name: 'ellipsis' },
  { char: '€', name: 'euro currency' },
  { char: '₹', name: 'rupee inr currency' },
  { char: '£', name: 'pound currency' },
  { char: '¥', name: 'yen currency' },
  { char: '¢', name: 'cent currency' },
  { char: '°', name: 'degree' },
  { char: '±', name: 'plus minus' },
  { char: '×', name: 'multiply' },
  { char: '÷', name: 'divide' },
  { char: '≠', name: 'not equal' },
  { char: '≈', name: 'approx' },
  { char: '≤', name: 'less equal' },
  { char: '≥', name: 'greater equal' },
  { char: '∞', name: 'infinity' },
  { char: '√', name: 'square root' },
  { char: '∑', name: 'sum sigma' },
  { char: 'π', name: 'pi greek' },
  { char: 'α', name: 'alpha greek' },
  { char: 'β', name: 'beta greek' },
  { char: 'γ', name: 'gamma greek' },
  { char: 'Δ', name: 'delta greek' },
  { char: 'Ω', name: 'omega greek' },
  { char: 'μ', name: 'mu micro greek' },
  { char: '→', name: 'arrow right' },
  { char: '←', name: 'arrow left' },
  { char: '↑', name: 'arrow up' },
  { char: '↓', name: 'arrow down' },
  { char: '↔', name: 'arrow both' },
  { char: '⇒', name: 'double arrow right' },
  { char: '½', name: 'half fraction' },
  { char: '¼', name: 'quarter fraction' },
  { char: '¾', name: 'three quarters fraction' },
  { char: '✓', name: 'check mark' },
  { char: '✗', name: 'cross x mark' },
  { char: '★', name: 'star filled' },
  { char: '☆', name: 'star outline' },
  { char: '♠', name: 'spade' },
  { char: '♥', name: 'heart' },
  { char: '♦', name: 'diamond' },
];

const EMOJIS: { char: string; name: string }[] = [
  { char: '😀', name: 'smile happy' },
  { char: '👍', name: 'thumbs up ok' },
  { char: '👎', name: 'thumbs down' },
  { char: '🎉', name: 'party celebrate' },
  { char: '🚀', name: 'rocket launch' },
  { char: '🔥', name: 'fire hot' },
  { char: '✨', name: 'sparkles' },
  { char: '💡', name: 'idea bulb' },
  { char: '📌', name: 'pin note' },
  { char: '📎', name: 'paperclip attach' },
  { char: '📝', name: 'memo note write' },
  { char: '📅', name: 'calendar date' },
  { char: '⏰', name: 'alarm clock time' },
  { char: '✅', name: 'check done green' },
  { char: '⚠️', name: 'warning alert' },
  { char: '❌', name: 'error cross red' },
  { char: '❓', name: 'question help' },
  { char: 'ℹ️', name: 'info' },
  { char: '📊', name: 'chart stats bar' },
  { char: '📈', name: 'growth chart up' },
  { char: '💼', name: 'briefcase work' },
  { char: '🔒', name: 'lock security' },
  { char: '🔑', name: 'key' },
  { char: '⭐', name: 'star favorite' },
  { char: '❤️', name: 'heart love' },
  { char: '🤝', name: 'handshake deal' },
  { char: '🎯', name: 'target goal' },
  { char: '🏆', name: 'trophy award' },
  { char: '📧', name: 'email mail' },
  { char: '📞', name: 'phone call' },
  { char: '🌐', name: 'globe web' },
  { char: '💻', name: 'laptop computer' },
];

export const SymbolsDialog = ({ open, onOpenChange }: SymbolsDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const [tab, setTab] = useState<'symbols' | 'emoji'>('symbols');
  const [query, setQuery] = useState('');

  const items = (tab === 'symbols' ? SYMBOLS : EMOJIS).filter((item) =>
    query.trim() ? item.name.toLowerCase().includes(query.toLowerCase()) || item.char.includes(query) : true,
  );

  const insertChar = (char: string) => {
    editor?.chain().focus().insertContent(char).run();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Special Characters & Emoji</DialogTitle>
          <DialogDescription>Click any character to insert it at your cursor.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 rounded-md border bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setTab('symbols')}
            className={cn(
              'flex-1 rounded py-1 text-xs font-medium transition',
              tab === 'symbols' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
            )}
          >
            Symbols
          </button>
          <button
            type="button"
            onClick={() => setTab('emoji')}
            className={cn(
              'flex-1 rounded py-1 text-xs font-medium transition',
              tab === 'emoji' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
            )}
          >
            Emoji
          </button>
        </div>

        <Input placeholder="Search characters..." value={query} onChange={(e) => setQuery(e.target.value)} className="h-8 text-xs" />

        <div className="grid max-h-60 grid-cols-8 gap-1 overflow-y-auto p-1">
          {items.map((item) => (
            <button
              key={item.char}
              type="button"
              title={item.name}
              onClick={() => insertChar(item.char)}
              className="flex aspect-square items-center justify-center rounded border border-transparent text-lg transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              {item.char}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
