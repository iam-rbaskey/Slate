'use client';

import { Trash2Icon } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

export const FootnotesPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { pageSettings, updatePageSettings } = useDocument();

  // Order strictly by live document position so re-ordering auto-renumbers everything.
  const orderedNoteIds = useMemo(() => {
    void version;
    if (!editor) return [] as string[];
    const ids: string[] = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'footnoteRef' && node.attrs.noteId) {
        ids.push(String(node.attrs.noteId));
      }
    });
    return ids;
  }, [editor, version]);

  if (orderedNoteIds.length === 0) return null;

  const noteMap = new Map(pageSettings.footnotes.map((n) => [n.id, n.text]));

  const updateNoteText = (id: string, text: string) => {
    const exists = pageSettings.footnotes.some((n) => n.id === id);
    const next = exists ? pageSettings.footnotes.map((n) => (n.id === id ? { ...n, text } : n)) : [...pageSettings.footnotes, { id, text }];
    updatePageSettings({ footnotes: next });
  };

  const removeNote = (id: string) => {
    if (editor) {
      const positions: Array<{ from: number; to: number }> = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'footnoteRef' && node.attrs.noteId === id) {
          positions.push({ from: pos, to: pos + node.nodeSize });
        }
      });
      const tr = editor.state.tr;
      for (let i = positions.length - 1; i >= 0; i--) {
        tr.delete(positions[i].from, positions[i].to);
      }
      editor.view.dispatch(tr);
    }
    updatePageSettings({ footnotes: pageSettings.footnotes.filter((n) => n.id !== id) });
  };

  const jumpBack = (id: string) => {
    const ref = document.getElementById(`ref-${id}`);
    if (ref) ref.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <section className="mx-auto mt-4 w-full max-w-[816px] rounded-md border-t border-slate-300 bg-white/90 px-6 py-3 shadow-sm print:border-t print:shadow-none">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {pageSettings.notePlacement === 'endnote' ? 'Endnotes' : 'Footnotes'}
        </span>
        <button
          type="button"
          onClick={() => updatePageSettings({ notePlacement: pageSettings.notePlacement === 'endnote' ? 'footnote' : 'endnote' })}
          className="text-[11px] font-medium text-indigo-600 hover:underline print:hidden"
        >
          Switch to {pageSettings.notePlacement === 'endnote' ? 'Footnotes' : 'Endnotes'}
        </button>
      </div>

      <ol className="space-y-1.5 text-xs">
        {orderedNoteIds.map((id, idx) => (
          <li key={id} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => jumpBack(id)}
              title="Jump back to reference"
              className="shrink-0 font-mono text-[11px] font-bold text-indigo-700 hover:underline"
            >
              [{idx + 1}]
            </button>
            <Input
              id={`note-${id}`}
              value={noteMap.get(id) ?? ''}
              onChange={(e) => updateNoteText(id, e.target.value)}
              placeholder="Write footnote text..."
              className="h-7 flex-1 text-xs"
            />
            <Button type="button" variant="ghost" size="icon" className="size-7 text-rose-500 print:hidden" onClick={() => removeNote(id)}>
              <Trash2Icon className="size-3.5" />
            </Button>
          </li>
        ))}
      </ol>
    </section>
  );
};
