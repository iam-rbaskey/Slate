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
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-[13.5px] text-emerald-950 print:hidden">
      <div className="flex items-center gap-2">
        <PenLineIcon className="size-3.5 text-emerald-700" />
        <span className="font-semibold">{isSuggesting ? 'Suggesting mode active' : 'Tracked changes'}</span>
        {changeCount > 0 && (
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
            {changeCount} {changeCount === 1 ? 'change' : 'changes'}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {changeCount > 0 && (
          <>
            <button
              type="button"
              onClick={() => editor.chain().focus().acceptSelectedChange().run()}
              className="inline-flex h-7 items-center gap-1 rounded bg-white px-2.5 font-medium text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100"
            >
              <CheckIcon className="size-3" /> Accept
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().rejectSelectedChange().run()}
              className="inline-flex h-7 items-center gap-1 rounded bg-white px-2.5 font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
            >
              <XIcon className="size-3" /> Reject
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().acceptAllChanges().run()}
              className="inline-flex h-7 items-center gap-1 rounded bg-emerald-600 px-2.5 font-medium text-white hover:bg-emerald-700"
            >
              <CheckCheckIcon className="size-3" /> Accept all
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().rejectAllChanges().run()}
              className="inline-flex h-7 items-center gap-1 rounded bg-rose-600 px-2.5 font-medium text-white hover:bg-rose-700"
            >
              <XCircleIcon className="size-3" /> Reject all
            </button>
          </>
        )}

        {isSuggesting && (
          <button
            type="button"
            onClick={() => setIsSuggesting(false)}
            className="ml-1 rounded px-2 py-0.5 font-medium text-slate-700 hover:bg-white/70"
          >
            Switch to Editing
          </button>
        )}
      </div>
    </div>
  );
};
