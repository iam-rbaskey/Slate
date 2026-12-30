'use client';

import { MinusIcon, PlusIcon, WifiOffIcon } from 'lucide-react';
import { useMemo } from 'react';

import { computeDocumentStats } from '@/lib/exporters';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

export const StatusBar = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const storeTotalPages = useEditorStore((state) => state.totalPages);
  const storeCurrentPage = useEditorStore((state) => state.currentPage);
  const { zoom, setZoom, totalPages, currentPage, saveStatus, isOffline, setActiveContextPanel } = useDocument();
  const displayTotal = Math.max(1, storeTotalPages || totalPages);
  const displayCurrent = Math.max(1, Math.min(displayTotal, storeCurrentPage || currentPage));

  const stats = useMemo(() => {
    void version;
    if (!editor || editor.isDestroyed || !editor.schema) return computeDocumentStats('', '', '');
    const { from, to } = editor.state.selection;
    const selectionText = from !== to ? editor.state.doc.textBetween(from, to, ' ') : '';
    return computeDocumentStats(editor.getText(), editor.getHTML(), selectionText);
  }, [editor, version]);

  const statusText =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'offline'
        ? 'Offline — saved locally'
        : saveStatus === 'error'
          ? 'Retrying…'
          : 'Saved';

  return (
    <footer className="glass-chrome flex min-h-8 shrink-0 items-center justify-between gap-2 border-t border-[var(--ws-border)] px-3 pb-[calc(0.25rem+env(safe-area-inset-bottom))] pt-1 text-[12px] text-[var(--ws-text-muted)] sm:grid sm:h-9 sm:grid-cols-[1fr_auto_1fr] sm:gap-3 sm:px-4 sm:py-0 sm:text-[13.5px] print:hidden">
      {/* Left: Status & Document Stats */}
      <div className="flex min-w-0 items-center gap-2 overflow-hidden sm:gap-3">
        <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[var(--ws-text-secondary)] sm:gap-2">
          {isOffline ? (
            <WifiOffIcon className="size-3.5 text-[#7899D4] sm:size-4" />
          ) : (
            <span className="size-2 rounded-full" style={{ backgroundColor: saveStatus === 'saved' ? '#7272AB' : '#7899D4' }} />
          )}
          <span className="truncate">{saveStatus === 'offline' ? 'Offline' : statusText}</span>
        </span>

        <span className="hidden h-3.5 w-px bg-[var(--ws-border-strong)] lg:inline-block" />

        <button
          type="button"
          onClick={() => setActiveContextPanel('stats')}
          className="hidden shrink-0 transition-colors duration-150 hover:text-[var(--ws-text)] lg:inline"
        >
          {stats.selectionWords > 0 ? `${stats.selectionWords} / ${stats.words} words` : `${stats.words} words`}
        </button>

        <span className="hidden shrink-0 xl:inline">
          Page {displayCurrent} of {displayTotal}
        </span>
      </div>

      {/* Center: Brand Attribution */}
      <span className="truncate whitespace-nowrap text-center text-[11px] font-medium tracking-wide text-[var(--ws-text-secondary)] sm:text-[13px]">
        A Unit of <strong className="font-semibold text-[var(--ws-text)]">BASKEYS Studio</strong>
      </span>

      {/* Right: Zoom Controls */}
      <div className="hidden shrink-0 items-center justify-end gap-2 sm:flex">
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => setZoom(Math.max(50, zoom - 10))}
          className="rounded-[7px] p-1 transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]"
        >
          <MinusIcon className="size-4" />
        </button>
        <input
          type="range"
          min={50}
          max={200}
          step={5}
          aria-label="Zoom level"
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="hidden h-1.5 w-20 cursor-pointer accent-[#7272AB] sm:block"
        />
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => setZoom(Math.min(200, zoom + 10))}
          className="rounded-[7px] p-1 transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]"
        >
          <PlusIcon className="size-4" />
        </button>
        <button
          type="button"
          title="Reset zoom to 100%"
          onClick={() => setZoom(100)}
          className="w-12 rounded-[7px] py-0.5 text-center font-mono text-[13px] font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]"
        >
          {zoom}%
        </button>
      </div>
    </footer>
  );
};
