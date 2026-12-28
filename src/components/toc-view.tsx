'use client';

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { RefreshCwIcon, Trash2Icon } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { useEditorStore } from '@/store/use-editor-store';

export const TocNodeView = ({ editor, deleteNode, updateAttributes }: NodeViewProps) => {
  const version = useEditorStore((state) => state.version);

  const headings = useMemo(() => {
    void version;
    const list: Array<{ level: number; text: string; pos: number; page: number }> = [];
    const totalSize = Math.max(1, editor.state.doc.content.size);
    let pageBreaks = 0;

    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'pageBreak') {
        pageBreaks++;
        return;
      }
      if (node.type.name === 'heading') {
        const text = node.textContent.trim();
        if (text) {
          const estPage = Math.max(1, pageBreaks + 1 + Math.floor((pos / totalSize) * 0.5));
          list.push({ level: (node.attrs.level as number) || 1, text, pos, page: estPage });
        }
      }
    });
    return list;
  }, [editor, version]);

  const jumpTo = (pos: number) => {
    editor
      .chain()
      .focus()
      .setTextSelection(pos + 1)
      .run();
    const dom = editor.view.nodeDOM(pos);
    if (dom instanceof HTMLElement) {
      dom.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <NodeViewWrapper contentEditable={false} className="my-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-bold uppercase tracking-wide text-slate-700">Table of Contents</span>
        <div className="flex items-center gap-1 print:hidden">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => updateAttributes({ refreshToken: Date.now() })}
          >
            <RefreshCwIcon className="mr-1 size-3" /> Update
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-6 text-rose-600" onClick={() => deleteNode()}>
            <Trash2Icon className="size-3" />
          </Button>
        </div>
      </div>

      {headings.length === 0 ? (
        <p className="text-xs italic text-slate-500">Add headings (H1–H6) to populate this live Table of Contents.</p>
      ) : (
        <ul className="space-y-1">
          {headings.map((h, idx) => (
            <li key={`${h.pos}-${idx}`} style={{ paddingLeft: `${(h.level - 1) * 16}px` }}>
              <button
                type="button"
                onClick={() => jumpTo(h.pos)}
                className="flex w-full items-baseline gap-2 rounded px-1 py-0.5 text-left text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <span className={h.level === 1 ? 'shrink-0 font-semibold' : 'shrink-0'}>{h.text}</span>
                <span className="flex-1 border-b border-dotted border-slate-300" />
                <span className="shrink-0 font-mono text-[10px] text-slate-500">{h.page}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </NodeViewWrapper>
  );
};
