'use client';

import {
  BoldIcon,
  CodeIcon,
  HighlighterIcon,
  ItalicIcon,
  Link2Icon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
  UnderlineIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

export const FloatingBubbleMenu = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    void version;
    if (!editor || editor.isDestroyed) {
      setCoords(null);
      return;
    }

    const { from, to, empty } = editor.state.selection;
    if (empty || editor.isActive('codeBlock') || editor.isActive('imageResize') || editor.isActive('image')) {
      setCoords(null);
      return;
    }

    try {
      const start = editor.view.coordsAtPos(from);
      const end = editor.view.coordsAtPos(to);
      const midX = (start.left + end.right) / 2;
      const top = Math.max(72, Math.min(start.top, end.top) - 52);
      setCoords({ top, left: Math.max(170, Math.min(window.innerWidth - 170, midX)) });
    } catch {
      setCoords(null);
    }
  }, [editor, version]);

  if (!editor || !coords) return null;

  const setLink = () => {
    const prev = String(editor.getAttributes('link').href ?? '');
    const url = window.prompt('Enter link URL (or #heading-slug):', prev);
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().setLink({ href: url.trim() }).run();
  };

  const btn = (active: boolean) =>
    cn(
      'flex size-8 items-center justify-center rounded-[9px] text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]',
      active && 'bg-[#7272AB] text-[#FCFCFC] hover:bg-[#7272AB]/90 hover:text-[#FCFCFC]',
    );

  return (
    <div
      style={{ top: coords.top, left: coords.left }}
      onMouseDown={(e) => e.preventDefault()}
      className="glass-popover fixed z-40 hidden -translate-x-1/2 items-center gap-0.5 rounded-[14px] p-1 sm:flex print:hidden"
    >
      <button type="button" title="Bold" className={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()}>
        <BoldIcon className="size-3.5" />
      </button>
      <button
        type="button"
        title="Italic"
        className={btn(editor.isActive('italic'))}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <ItalicIcon className="size-3.5" />
      </button>
      <button
        type="button"
        title="Underline"
        className={btn(editor.isActive('underline'))}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <UnderlineIcon className="size-3.5" />
      </button>
      <button
        type="button"
        title="Strikethrough"
        className={btn(editor.isActive('strike'))}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <StrikethroughIcon className="size-3.5" />
      </button>
      <button
        type="button"
        title="Highlight"
        className={btn(editor.isActive('highlight'))}
        onClick={() => editor.chain().focus().toggleHighlight({ color: '#fef08a' }).run()}
      >
        <HighlighterIcon className="size-3.5" />
      </button>
      <button
        type="button"
        title="Inline code"
        className={btn(editor.isActive('code'))}
        onClick={() => editor.chain().focus().toggleCode().run()}
      >
        <CodeIcon className="size-3.5" />
      </button>
      <button
        type="button"
        title="Superscript"
        className={btn(editor.isActive('superscript'))}
        onClick={() => editor.chain().focus().toggleSuperscript().run()}
      >
        <SuperscriptIcon className="size-3.5" />
      </button>
      <button
        type="button"
        title="Subscript"
        className={btn(editor.isActive('subscript'))}
        onClick={() => editor.chain().focus().toggleSubscript().run()}
      >
        <SubscriptIcon className="size-3.5" />
      </button>
      <button type="button" title="Add/edit link" className={btn(editor.isActive('link'))} onClick={setLink}>
        <Link2Icon className="size-3.5" />
      </button>
    </div>
  );
};
