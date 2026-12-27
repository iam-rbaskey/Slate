'use client';

import { ListTreeIcon, XIcon } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

interface HeadingItem {
  level: number;
  text: string;
  pos: number;
}

export const OutlineSidebar = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { showOutline, setShowOutline } = useDocument();

  const headings = useMemo<HeadingItem[]>(() => {
    void version;
    if (!editor) return [];

    const items: HeadingItem[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading') {
        const text = node.textContent.trim();
        if (text) {
          items.push({ level: (node.attrs.level as number) || 1, text, pos });
        }
      }
    });
    return items;
  }, [editor, version]);

  if (!showOutline) return null;

  const jumpToHeading = (pos: number) => {
    if (!editor) return;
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
    <aside
      aria-label="Document outline"
      className="fixed bottom-9 left-0 top-[116px] z-10 hidden w-60 flex-col border-r bg-white/95 backdrop-blur md:flex print:hidden"
    >
      <div className="flex items-center justify-between border-b px-3 py-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <ListTreeIcon className="size-3.5 text-indigo-600" />
          Navigation
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6"
          aria-label="Close outline"
          onClick={() => setShowOutline(false)}
        >
          <XIcon className="size-3.5" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {headings.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            Add headings (H1–H6) to your document to see them in the navigation outline.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {headings.map((heading, idx) => (
              <li key={`${heading.pos}-${idx}`}>
                <button
                  type="button"
                  onClick={() => jumpToHeading(heading.pos)}
                  style={{ paddingLeft: `${(heading.level - 1) * 12 + 8}px` }}
                  className={cn(
                    'w-full truncate rounded-sm py-1.5 pr-2 text-left text-xs transition hover:bg-indigo-50 hover:text-indigo-700',
                    heading.level === 1 && 'font-semibold text-slate-900',
                    heading.level === 2 && 'font-medium text-slate-700',
                    heading.level >= 3 && 'text-slate-500',
                  )}
                >
                  {heading.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};
