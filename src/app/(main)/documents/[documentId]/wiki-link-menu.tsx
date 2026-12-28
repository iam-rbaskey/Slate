'use client';

import { FileTextIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { getDocumentPath } from '@/lib/document-url';
import { listDocuments } from '@/lib/documents-api';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import type { DocumentSummary } from '@/types/document';

export const WikiLinkMenu = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const linkState = useMemo(() => {
    void version;
    if (!editor || editor.isDestroyed) return null;
    const { selection } = editor.state;
    if (!selection.empty) return null;
    const { $from } = selection;
    if (!$from.parent.isTextblock || $from.parent.type.name === 'codeBlock') return null;

    const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\0', '\0');
    const match = textBefore.match(/\[\[([^\]]*)$/);
    if (!match) return null;

    try {
      const coords = editor.view.coordsAtPos($from.pos);
      return { query: match[1].toLowerCase(), from: $from.pos - match[0].length, to: $from.pos, top: coords.bottom + 6, left: coords.left };
    } catch {
      return null;
    }
  }, [editor, version]);

  useEffect(() => {
    if (!linkState) return;
    void listDocuments({ limit: 40, view: 'all' })
      .then((res) => setDocs(res.items))
      .catch(() => setDocs([]));
  }, [linkState]);

  const matches = useMemo(() => {
    if (!linkState) return [];
    return docs.filter((d) => !linkState.query || d.title.toLowerCase().includes(linkState.query)).slice(0, 8);
  }, [docs, linkState]);

  useEffect(() => {
    setActiveIndex(0);
  }, [linkState?.query]);

  useEffect(() => {
    if (!editor || !linkState || matches.length === 0) return;

    const insertDocLink = (doc: DocumentSummary) => {
      editor
        .chain()
        .focus()
        .deleteRange({ from: linkState.from, to: linkState.to })
        .insertContent(`<a href="${getDocumentPath(doc)}">${doc.title}</a> `)
        .run();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % matches.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + matches.length) % matches.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        insertDocLink(matches[activeIndex] ?? matches[0]);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [editor, linkState, matches, activeIndex]);

  if (!editor || !linkState || matches.length === 0) return null;

  return (
    <div
      style={{ top: Math.min(window.innerHeight - 240, linkState.top), left: Math.min(window.innerWidth - 260, linkState.left) }}
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-40 w-60 rounded-lg border bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900 print:hidden"
    >
      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Link to page</div>
      {matches.map((doc, idx) => (
        <button
          key={doc.id}
          type="button"
          onClick={() =>
            editor
              .chain()
              .focus()
              .deleteRange({ from: linkState.from, to: linkState.to })
              .insertContent(`<a href="${getDocumentPath(doc)}">${doc.title}</a> `)
              .run()
          }
          className={cn(
            'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs',
            idx === activeIndex ? 'bg-indigo-50 text-indigo-800' : 'hover:bg-slate-50',
          )}
        >
          <FileTextIcon className="size-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{doc.title}</span>
        </button>
      ))}
    </div>
  );
};
