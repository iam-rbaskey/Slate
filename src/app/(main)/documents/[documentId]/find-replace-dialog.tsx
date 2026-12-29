'use client';

import { ChevronDownIcon, ChevronUpIcon, ReplaceAllIcon, ReplaceIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { findReplacePluginKey } from '@/extensions/find-replace';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

export const FindReplaceDialog = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { isFindOpen, setIsFindOpen } = useDocument();

  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);

  void version;
  const searchState = editor ? findReplacePluginKey.getState(editor.state) : undefined;
  const matchCount = searchState?.results.length ?? 0;
  const currentIndex = searchState?.currentIndex ?? 0;

  useEffect(() => {
    if (!editor || !isFindOpen) return;
    editor.commands.setSearchOptions({ searchTerm, matchCase, wholeWord });
  }, [editor, isFindOpen, searchTerm, matchCase, wholeWord]);

  useEffect(() => {
    if (!isFindOpen && editor) {
      editor.commands.clearSearch();
    }
  }, [isFindOpen, editor]);

  const scrollToActiveMatch = () => {
    if (!editor) return;
    const updated = findReplacePluginKey.getState(editor.state);
    const active = updated?.results[updated.currentIndex];
    if (!active) return;
    const coords = editor.view.coordsAtPos(active.from);
    window.scrollTo({ top: Math.max(0, window.scrollY + coords.top - 220), behavior: 'smooth' });
  };

  if (!isFindOpen) return null;

  const handleNext = () => {
    editor?.commands.nextSearchResult();
    setTimeout(scrollToActiveMatch, 0);
  };

  const handlePrev = () => {
    editor?.commands.previousSearchResult();
    setTimeout(scrollToActiveMatch, 0);
  };

  const handleClose = () => {
    editor?.commands.clearSearch();
    setIsFindOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Find and replace"
      onKeyDown={(e) => {
        if (e.key === 'Escape') handleClose();
      }}
      className="glass-popover fixed inset-x-3 top-[calc(6.25rem+env(safe-area-inset-top))] z-30 flex w-auto flex-col gap-2 rounded-[16px] p-3 text-[var(--ws-text)] shadow-xl sm:inset-x-auto sm:right-4 sm:top-[118px] sm:w-80 print:hidden"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[var(--ws-text)]">Find & Replace</span>
        <Button type="button" variant="ghost" size="icon" className="size-6" aria-label="Close find and replace" onClick={handleClose}>
          <XIcon className="size-3.5" />
        </Button>
      </div>

      <div className="flex items-center gap-1.5">
        <Input
          autoFocus
          placeholder="Find..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (e.shiftKey) handlePrev();
              else handleNext();
            }
          }}
          className="h-9 text-[16px] sm:h-8 sm:text-xs"
        />
        <span className="w-12 shrink-0 text-center text-[11px] text-muted-foreground">
          {matchCount === 0 ? '0 / 0' : `${currentIndex + 1} / ${matchCount}`}
        </span>
        <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0" aria-label="Previous match" onClick={handlePrev}>
          <ChevronUpIcon className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0" aria-label="Next match" onClick={handleNext}>
          <ChevronDownIcon className="size-4" />
        </Button>
      </div>

      <Input
        placeholder="Replace with..."
        value={replaceTerm}
        onChange={(e) => setReplaceTerm(e.target.value)}
        className="h-9 text-[16px] sm:h-8 sm:text-xs"
      />

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMatchCase((prev) => !prev)}
            className={cn(
              'rounded-[7px] border px-2 py-0.5 text-[11px] font-medium transition',
              matchCase
                ? 'border-[#7272AB] bg-[var(--accent-soft)] text-[#7272AB]'
                : 'border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--control-hover)]',
            )}
          >
            Aa
          </button>
          <button
            type="button"
            onClick={() => setWholeWord((prev) => !prev)}
            className={cn(
              'rounded-[7px] border px-2 py-0.5 text-[11px] font-medium transition',
              wholeWord
                ? 'border-[#7272AB] bg-[var(--accent-soft)] text-[#7272AB]'
                : 'border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--control-hover)]',
            )}
          >
            Word
          </button>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={matchCount === 0}
            onClick={() => editor?.commands.replaceCurrentResult(replaceTerm)}
          >
            <ReplaceIcon className="size-3.5" />
            Replace
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={matchCount === 0}
            onClick={() => editor?.commands.replaceAllResults(replaceTerm)}
          >
            <ReplaceAllIcon className="size-3.5" />
            All
          </Button>
        </div>
      </div>
    </div>
  );
};
