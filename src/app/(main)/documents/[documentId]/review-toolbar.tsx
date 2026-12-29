'use client';

import { CheckCheckIcon, CheckIcon, PenLineIcon, XCircleIcon, XIcon } from 'lucide-react';
import { useMemo } from 'react';

import { countTrackedChanges } from '@/extensions/track-changes';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

export const ReviewToolbar = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { isSuggesting, setIsSuggesting } = useDocument();

  const changeCount = useMemo(() => {
    void version;
    if (!editor) return 0;
    return countTrackedChanges(editor.state.doc);
  }, [editor, version]);

  if (!editor || (!isSuggesting && changeCount === 0)) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ws-border)] bg-[var(--accent-secondary-soft)] px-3 py-1 text-xs text-[var(--ws-text)] print:hidden">
      <div className="flex items-center gap-2">
        <PenLineIcon className="size-3.5 text-[#7899D4]" />
        <span className="font-medium">{isSuggesting ? 'Suggesting mode' : 'Tracked suggestions'}</span>
        {changeCount > 0 && <span className="text-[11px] text-[var(--ws-text-muted)]">({changeCount})</span>}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {changeCount > 0 && (
          <>
            <button
              type="button"
              onClick={() => editor.chain().focus().acceptSelectedChange().run()}
              className="inline-flex h-6 items-center gap-1 rounded-[7px] bg-[var(--control-bg)] px-2 font-medium hover:bg-[#7272AB] hover:text-[#FCFCFC]"
            >
              <CheckIcon className="size-3" /> Accept
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().rejectSelectedChange().run()}
              className="inline-flex h-6 items-center gap-1 rounded-[7px] bg-[var(--control-bg)] px-2 font-medium hover:bg-[#7899D4] hover:text-[#000000]"
            >
              <XIcon className="size-3" /> Reject
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().acceptAllChanges().run()}
              className="inline-flex h-6 items-center gap-1 rounded-[7px] bg-[#7272AB] px-2 font-medium text-[#FCFCFC] hover:opacity-90"
            >
              <CheckCheckIcon className="size-3" /> Accept all
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().rejectAllChanges().run()}
              className="inline-flex h-6 items-center gap-1 rounded-[7px] bg-[var(--control-bg)] px-2 font-medium hover:bg-[var(--ws-surface-hover)]"
            >
              <XCircleIcon className="size-3" /> Reject all
            </button>
          </>
        )}

        {isSuggesting && (
          <button
            type="button"
            onClick={() => setIsSuggesting(false)}
            className="ml-1 rounded-[7px] px-2 py-0.5 font-medium text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
};
