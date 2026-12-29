'use client';

import { PanelRightIcon, Redo2Icon, SearchIcon, Undo2Icon } from 'lucide-react';
import { Outfit } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';

import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { type NavTab, useDocument } from './document-context';
import { DocumentInput } from './document-input';

const outfit = Outfit({ subsets: ['latin'], weight: ['700'] });

const NAV_TABS: Array<{ id: NavTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'file', label: 'File' },
  { id: 'edit', label: 'Edit' },
  { id: 'insert', label: 'Insert' },
  { id: 'format', label: 'Format' },
  { id: 'view', label: 'View' },
  { id: 'document', label: 'Document' },
  { id: 'version', label: 'Version' },
  { id: 'help', label: 'Help' },
];

export const WorkstationTopChrome = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);
  const { activeNavTab, selectNavTab, isContextPanelOpen, setIsContextPanelOpen } = useDocument();

  return (
    <div className="pt-[env(safe-area-inset-top)] print:hidden">
      {/* Row 1: Identity, Document Title, Undo/Redo, Search, Appearance, Panel Toggle */}
      <div className="flex h-12 items-center justify-between gap-2 px-2.5 sm:h-14 sm:gap-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Link
            href="/"
            aria-label="Back to Slate documents"
            className="flex shrink-0 items-center gap-2.5 rounded-[10px] pr-0.5 transition-opacity duration-150 hover:opacity-80 sm:pr-1"
          >
            <Image src="/slate_logo.png" alt="Slate" width={28} height={28} className="size-7 rounded-[8px]" priority />
            <span className={cn(outfit.className, 'hidden text-[20px] font-bold tracking-tight text-[var(--ws-text)] sm:inline')}>
              Slate
            </span>
          </Link>

          <span className="hidden h-5 w-px bg-[var(--ws-border-strong)] sm:inline-block" />

          <DocumentInput />
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            title="Undo (⌘Z)"
            aria-label="Undo"
            disabled={!editor?.can().undo()}
            onClick={() => editor?.commands.undo()}
            className="hidden size-10 items-center justify-center rounded-[10px] text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)] disabled:opacity-35 sm:flex"
          >
            <Undo2Icon className="size-[19px]" />
          </button>
          <button
            type="button"
            title="Redo (⌘⇧Z)"
            aria-label="Redo"
            disabled={!editor?.can().redo()}
            onClick={() => editor?.commands.redo()}
            className="hidden size-10 items-center justify-center rounded-[10px] text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)] disabled:opacity-35 sm:flex"
          >
            <Redo2Icon className="size-[19px]" />
          </button>

          <button
            type="button"
            title="Quick Jump (⌘K)"
            aria-label="Quick Jump"
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
            className="hidden h-10 items-center gap-2 rounded-[10px] bg-[var(--control-bg)] px-3 text-[14.5px] font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)] lg:inline-flex"
          >
            <SearchIcon className="size-[17px]" />
            <span>Search</span>
            <kbd className="rounded-[6px] bg-[var(--ws-surface-subtle)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--ws-text-muted)]">
              ⌘K
            </kbd>
          </button>

          <ThemeToggle compact className="md:hidden" />
          <ThemeToggle className="hidden md:inline-flex" />

          <button
            type="button"
            title={isContextPanelOpen ? 'Hide properties panel' : 'Show properties panel'}
            aria-label="Toggle properties panel"
            aria-pressed={isContextPanelOpen}
            onClick={() => setIsContextPanelOpen(!isContextPanelOpen)}
            className={cn(
              'flex size-10 items-center justify-center rounded-[10px] transition-colors duration-150',
              isContextPanelOpen
                ? 'bg-[var(--accent-soft)] text-[#7272AB]'
                : 'text-[var(--ws-text-secondary)] hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]',
            )}
          >
            <PanelRightIcon className="size-[19px]" />
          </button>
        </div>
      </div>

      {/* Row 2: Clean Navbar Menu Tabs — clicking any tab opens its menu in the left toolbar (no dropdowns) */}
      <nav
        aria-label="Editor sections"
        className="no-scrollbar flex h-10 touch-pan-x snap-x items-end gap-0.5 overflow-x-auto border-t border-[var(--ws-border)] px-2 sm:h-11 sm:gap-1 sm:px-4"
      >
        {NAV_TABS.map((tab) => {
          const isActive = activeNavTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => selectNavTab(tab.id)}
              className={cn(
                'relative shrink-0 snap-start px-2.5 pb-2 pt-1.5 text-[14px] font-medium transition-colors duration-150 sm:px-3.5 sm:pb-2.5 sm:pt-2 sm:text-[15.5px]',
                isActive ? 'font-semibold text-[#7272AB]' : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]',
              )}
            >
              {tab.label}
              {isActive && <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[#7272AB]" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
