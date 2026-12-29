'use client';

import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ArrowDownToLineIcon,
  ArrowRightToLineIcon,
  BarChart3Icon,
  BoldIcon,
  BookmarkPlusIcon,
  CaseSensitiveIcon,
  ChevronRightIcon,
  ClipboardIcon,
  ClipboardTypeIcon,
  CodeIcon,
  CopyIcon,
  HighlighterIcon,
  HistoryIcon,
  ImageIcon,
  InfoIcon,
  ItalicIcon,
  Link2Icon,
  ListChecksIcon,
  ListIcon,
  ListOrderedIcon,
  MessageSquareQuoteIcon,
  PrinterIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  RotateCwIcon,
  ScissorsIcon,
  SearchIcon,
  SeparatorHorizontalIcon,
  SigmaIcon,
  SparklesIcon,
  StrikethroughIcon,
  TableIcon,
  Trash2Icon,
  TypeIcon,
  UnderlineIcon,
  Undo2Icon,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { saveVersion } from '@/lib/documents-api';
import { type TextCaseMode, transformTextCase } from '@/lib/text-case';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

interface ContextMenuPoint {
  x: number;
  y: number;
}

interface EditorContextMenuProps {
  position: ContextMenuPoint | null;
  onClose: () => void;
}

type SubMenuId = 'style' | 'align' | 'lists' | 'case' | 'insert' | null;

export const EditorContextMenu = ({ position, onClose }: EditorContextMenuProps) => {
  const editor = useEditorStore((state) => state.editor);
  const {
    document: doc,
    leftMargin,
    rightMargin,
    pageSettings,
    updatePageSettings,
    refreshVersions,
    setActiveContextPanel,
    setIsFindOpen,
    setIsSymbolsOpen,
    setIsImageOptionsOpen,
    setIsPdfExportOpen,
  } = useDocument();

  const menuRef = useRef<HTMLDivElement>(null);
  const [openSub, setOpenSub] = useState<SubMenuId>(null);
  const [coords, setCoords] = useState<ContextMenuPoint>({ x: -9999, y: -9999 });

  useEffect(() => {
    setOpenSub(null);
  }, [position]);

  // Clamp cleanly inside viewport so menu never clips off the bottom/right edges.
  useLayoutEffect(() => {
    if (!position || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 12;
    const maxX = Math.max(pad, window.innerWidth - rect.width - pad);
    const maxY = Math.max(pad, window.innerHeight - rect.height - pad);
    setCoords({
      x: Math.min(Math.max(pad, position.x), maxX),
      y: Math.min(Math.max(pad, position.y), maxY),
    });
  }, [position]);

  // Dismiss on Escape, outside click, or scroll.
  useEffect(() => {
    if (!position) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    const handleResize = () => onClose();

    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleDown, true);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleDown, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [position, onClose]);

  if (!position) return null;

  const hasSelection = Boolean(editor && !editor.state.selection.empty);
  const inTable = Boolean(editor?.isActive('table'));
  const inImage = Boolean(editor && (editor.isActive('imageResize') || editor.isActive('image')));
  const inCode = Boolean(editor?.isActive('codeBlock'));

  const runAndClose = (fn: () => void) => {
    fn();
    onClose();
  };

  const getSelectedText = () => {
    if (!editor) return '';
    const { from, to } = editor.state.selection;
    return editor.state.doc.textBetween(from, to, '\n');
  };

  const handleCopy = async () => {
    const text = getSelectedText();
    if (!text) {
      toast.info('Select text first to copy.');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      document.execCommand('copy');
    }
  };

  const handleCut = async () => {
    if (!editor || !hasSelection) return;
    const text = getSelectedText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      document.execCommand('copy');
    }
    editor.chain().focus().deleteSelection().run();
  };

  const handlePaste = async (plainTextOnly = false) => {
    if (!editor) return;
    try {
      if (!plainTextOnly && navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes('text/html')) {
            const blob = await item.getType('text/html');
            const html = await blob.text();
            editor.chain().focus().insertContent(html).run();
            return;
          }
        }
      }
      const text = await navigator.clipboard.readText();
      if (text) editor.chain().focus().insertContent(text).run();
    } catch {
      toast.info('Use ⌘V to paste from clipboard.');
    }
  };

  const applyCase = (mode: TextCaseMode) => {
    if (!editor || !hasSelection) {
      toast.info('Select text first to change case.');
      return;
    }
    const { from, to } = editor.state.selection;
    editor.chain().focus().insertContentAt({ from, to }, transformTextCase(getSelectedText(), mode)).run();
  };

  const insertFootnote = () => {
    if (!editor) return;
    const noteId = `fn-${Date.now()}`;
    editor.chain().focus().insertFootnoteRef(noteId).run();
    updatePageSettings({ footnotes: [...pageSettings.footnotes, { id: noteId, text: '' }] });
    setTimeout(() => document.getElementById(`note-${noteId}`)?.focus(), 80);
  };

  const handleSaveRevision = async () => {
    if (!editor) return;
    if (typeof window !== 'undefined' && !window.navigator.onLine) {
      toast.info('Offline — edits are saved locally.');
      return;
    }
    try {
      await saveVersion(doc.id, {
        title: doc.title,
        content: editor.getHTML(),
        leftMargin,
        rightMargin,
        message: 'Saved revision',
        force: true,
      });
      await refreshVersions();
      toast.success('Revision saved.');
    } catch {
      toast.error('Could not save revision.');
    }
  };

  const flipSubLeft = coords.x + 260 + 210 > (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const inlineSub = typeof window !== 'undefined' && window.innerWidth < 640;

  const rowClass =
    'flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-[14px] font-medium text-[var(--ws-text)] transition-colors duration-100 hover:bg-[#7272AB] hover:text-[#FCFCFC] disabled:pointer-events-none disabled:opacity-40';

  const quickBtn = (active: boolean) =>
    cn(
      'flex size-8 items-center justify-center rounded-[8px] text-[var(--ws-text-secondary)] transition-colors duration-100 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]',
      active && 'bg-[#7272AB] text-[#FCFCFC] hover:bg-[#7272AB] hover:text-[#FCFCFC]',
    );

  const renderSubMenu = (id: Exclude<SubMenuId, null>, label: string, icon: React.ReactNode, content: React.ReactNode) => (
    <div
      className="relative"
      onMouseEnter={() => {
        if (!inlineSub) setOpenSub(id);
      }}
      onMouseLeave={() => {
        if (!inlineSub) setOpenSub(null);
      }}
    >
      <button type="button" onClick={() => setOpenSub(openSub === id ? null : id)} className={rowClass}>
        <span className="flex items-center gap-2.5">
          {icon}
          {label}
        </span>
        <ChevronRightIcon
          className={cn('size-3.5 opacity-60 transition-transform duration-150', inlineSub && openSub === id && 'rotate-90')}
        />
      </button>

      {openSub === id && (
        <div
          className={cn(
            inlineSub
              ? 'my-1 ml-3 space-y-0.5 rounded-[11px] border border-[var(--ws-border)] bg-[var(--control-bg)] p-1'
              : cn(
                  'glass-popover absolute top-[-6px] z-50 w-52 rounded-[14px] p-1.5',
                  flipSubLeft ? 'right-full mr-1.5' : 'left-full ml-1.5',
                ),
          )}
        >
          {content}
        </div>
      )}
    </div>
  );

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Document context menu"
      style={{ left: coords.x, top: coords.y }}
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="glass-popover fixed z-[60] max-h-[78dvh] w-[min(264px,calc(100vw-24px))] select-none overflow-y-auto overscroll-contain rounded-[16px] p-1.5 text-[var(--ws-text)] sm:overflow-visible print:hidden"
    >
      {/* Quick inline formatting strip */}
      <div className="mb-1 flex items-center justify-between gap-0.5 rounded-[10px] bg-[var(--control-bg)] p-1">
        <button
          type="button"
          title="Bold (⌘B)"
          className={quickBtn(Boolean(editor?.isActive('bold')))}
          onClick={() => runAndClose(() => editor?.chain().focus().toggleBold().run())}
        >
          <BoldIcon className="size-4" />
        </button>
        <button
          type="button"
          title="Italic (⌘I)"
          className={quickBtn(Boolean(editor?.isActive('italic')))}
          onClick={() => runAndClose(() => editor?.chain().focus().toggleItalic().run())}
        >
          <ItalicIcon className="size-4" />
        </button>
        <button
          type="button"
          title="Underline (⌘U)"
          className={quickBtn(Boolean(editor?.isActive('underline')))}
          onClick={() => runAndClose(() => editor?.chain().focus().toggleUnderline().run())}
        >
          <UnderlineIcon className="size-4" />
        </button>
        <button
          type="button"
          title="Strikethrough"
          className={quickBtn(Boolean(editor?.isActive('strike')))}
          onClick={() => runAndClose(() => editor?.chain().focus().toggleStrike().run())}
        >
          <StrikethroughIcon className="size-4" />
        </button>
        <button
          type="button"
          title="Inline code"
          className={quickBtn(Boolean(editor?.isActive('code')))}
          onClick={() => runAndClose(() => editor?.chain().focus().toggleCode().run())}
        >
          <CodeIcon className="size-4" />
        </button>
        <button
          type="button"
          title="Highlight"
          className={quickBtn(Boolean(editor?.isActive('highlight')))}
          onClick={() => runAndClose(() => editor?.chain().focus().toggleHighlight({ color: '#FEF08A' }).run())}
        >
          <HighlighterIcon className="size-4" />
        </button>
        <button
          type="button"
          title="Insert link"
          className={quickBtn(Boolean(editor?.isActive('link')))}
          onClick={() =>
            runAndClose(() => {
              const prev = String(editor?.getAttributes('link').href ?? '');
              const url = window.prompt('Link URL:', prev);
              if (url === null) return;
              if (!url.trim()) editor?.chain().focus().unsetLink().run();
              else editor?.chain().focus().setLink({ href: url.trim() }).run();
            })
          }
        >
          <Link2Icon className="size-4" />
        </button>
      </div>

      {/* Clipboard */}
      <button type="button" disabled={!hasSelection} onClick={() => runAndClose(() => void handleCut())} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <ScissorsIcon className="size-4" /> Cut
        </span>
        <span className="font-mono text-[12px] opacity-55">⌘X</span>
      </button>
      <button type="button" disabled={!hasSelection} onClick={() => runAndClose(() => void handleCopy())} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <CopyIcon className="size-4" /> Copy
        </span>
        <span className="font-mono text-[12px] opacity-55">⌘C</span>
      </button>
      <button type="button" onClick={() => runAndClose(() => void handlePaste(false))} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <ClipboardIcon className="size-4" /> Paste
        </span>
        <span className="font-mono text-[12px] opacity-55">⌘V</span>
      </button>
      <button type="button" onClick={() => runAndClose(() => void handlePaste(true))} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <ClipboardTypeIcon className="size-4" /> Paste plain text
        </span>
        <span className="font-mono text-[12px] opacity-55">⌘⇧V</span>
      </button>
      <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().selectAll().run())} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <TypeIcon className="size-4" /> Select all
        </span>
        <span className="font-mono text-[12px] opacity-55">⌘A</span>
      </button>

      <div className="my-1 h-px bg-[var(--ws-border)]" />

      {/* Undo / Redo */}
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          disabled={!editor?.can().undo()}
          onClick={() => runAndClose(() => editor?.commands.undo())}
          className={rowClass}
        >
          <span className="flex items-center gap-2">
            <Undo2Icon className="size-4" /> Undo
          </span>
        </button>
        <button
          type="button"
          disabled={!editor?.can().redo()}
          onClick={() => runAndClose(() => editor?.commands.redo())}
          className={rowClass}
        >
          <span className="flex items-center gap-2">
            <Redo2Icon className="size-4" /> Redo
          </span>
        </button>
      </div>

      <div className="my-1 h-px bg-[var(--ws-border)]" />

      {/* Formatting submenus */}
      {renderSubMenu(
        'style',
        'Text Style',
        <TypeIcon className="size-4" />,
        <>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().setParagraph().run())} className={rowClass}>
            Normal text
          </button>
          <button
            type="button"
            onClick={() => runAndClose(() => editor?.chain().focus().toggleHeading({ level: 1 }).run())}
            className={rowClass}
          >
            <span className="font-bold">Heading 1</span>
          </button>
          <button
            type="button"
            onClick={() => runAndClose(() => editor?.chain().focus().toggleHeading({ level: 2 }).run())}
            className={rowClass}
          >
            <span className="font-semibold">Heading 2</span>
          </button>
          <button
            type="button"
            onClick={() => runAndClose(() => editor?.chain().focus().toggleHeading({ level: 3 }).run())}
            className={rowClass}
          >
            Heading 3
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().toggleBlockquote().run())} className={rowClass}>
            Quote
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().toggleCodeBlock().run())} className={rowClass}>
            Code block
          </button>
        </>,
      )}

      {renderSubMenu(
        'align',
        'Alignment',
        <AlignLeftIcon className="size-4" />,
        <>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().setTextAlign('left').run())} className={rowClass}>
            <span className="flex items-center gap-2">
              <AlignLeftIcon className="size-4" /> Left
            </span>
          </button>
          <button
            type="button"
            onClick={() => runAndClose(() => editor?.chain().focus().setTextAlign('center').run())}
            className={rowClass}
          >
            <span className="flex items-center gap-2">
              <AlignCenterIcon className="size-4" /> Center
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().setTextAlign('right').run())} className={rowClass}>
            <span className="flex items-center gap-2">
              <AlignRightIcon className="size-4" /> Right
            </span>
          </button>
          <button
            type="button"
            onClick={() => runAndClose(() => editor?.chain().focus().setTextAlign('justify').run())}
            className={rowClass}
          >
            <span className="flex items-center gap-2">
              <AlignJustifyIcon className="size-4" /> Justify
            </span>
          </button>
        </>,
      )}

      {renderSubMenu(
        'lists',
        'Lists',
        <ListIcon className="size-4" />,
        <>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().toggleBulletList().run())} className={rowClass}>
            <span className="flex items-center gap-2">
              <ListIcon className="size-4" /> Bullet list
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().toggleOrderedList().run())} className={rowClass}>
            <span className="flex items-center gap-2">
              <ListOrderedIcon className="size-4" /> Numbered list
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().toggleTaskList().run())} className={rowClass}>
            <span className="flex items-center gap-2">
              <ListChecksIcon className="size-4" /> Checklist
            </span>
          </button>
        </>,
      )}

      {renderSubMenu(
        'case',
        'Change Case',
        <CaseSensitiveIcon className="size-4" />,
        <>
          <button type="button" onClick={() => runAndClose(() => applyCase('sentence'))} className={rowClass}>
            Sentence case
          </button>
          <button type="button" onClick={() => runAndClose(() => applyCase('lower'))} className={rowClass}>
            lowercase
          </button>
          <button type="button" onClick={() => runAndClose(() => applyCase('upper'))} className={rowClass}>
            UPPERCASE
          </button>
          <button type="button" onClick={() => runAndClose(() => applyCase('title'))} className={rowClass}>
            Title Case
          </button>
        </>,
      )}

      <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().unsetAllMarks().run())} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <RemoveFormattingIcon className="size-4" /> Clear formatting
        </span>
      </button>

      {/* Context-specific object controls */}
      {inTable && (
        <>
          <div className="my-1 h-px bg-[var(--ws-border)]" />
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().addRowAfter().run())} className={rowClass}>
            <span className="flex items-center gap-2.5">
              <ArrowDownToLineIcon className="size-4" /> Add row below
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().addColumnAfter().run())} className={rowClass}>
            <span className="flex items-center gap-2.5">
              <ArrowRightToLineIcon className="size-4" /> Add column right
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => setActiveContextPanel('table'))} className={rowClass}>
            <span className="flex items-center gap-2.5">
              <TableIcon className="size-4" /> Table properties…
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().deleteTable().run())} className={rowClass}>
            <span className="flex items-center gap-2.5 text-[#7899D4]">
              <Trash2Icon className="size-4" /> Delete table
            </span>
          </button>
        </>
      )}

      {inImage && (
        <>
          <div className="my-1 h-px bg-[var(--ws-border)]" />
          <button
            type="button"
            onClick={() =>
              runAndClose(() => {
                const name = editor?.isActive('imageResize') ? 'imageResize' : 'image';
                const rot = Number(editor?.getAttributes(name).rotation) || 0;
                editor
                  ?.chain()
                  .focus()
                  .updateAttributes(name, { rotation: (rot + 90) % 360 })
                  .run();
              })
            }
            className={rowClass}
          >
            <span className="flex items-center gap-2.5">
              <RotateCwIcon className="size-4" /> Rotate 90°
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => setIsImageOptionsOpen(true))} className={rowClass}>
            <span className="flex items-center gap-2.5">
              <ImageIcon className="size-4" /> Image options…
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().deleteSelection().run())} className={rowClass}>
            <span className="flex items-center gap-2.5 text-[#7899D4]">
              <Trash2Icon className="size-4" /> Delete image
            </span>
          </button>
        </>
      )}

      {inCode && (
        <>
          <div className="my-1 h-px bg-[var(--ws-border)]" />
          <button
            type="button"
            onClick={() =>
              runAndClose(() => {
                if (!editor) return;
                void navigator.clipboard.writeText(editor.state.selection.$from.parent.textContent);
                toast.success('Copied code.');
              })
            }
            className={rowClass}
          >
            <span className="flex items-center gap-2.5">
              <CopyIcon className="size-4" /> Copy code block
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.chain().focus().setParagraph().run())} className={rowClass}>
            <span className="flex items-center gap-2.5">
              <TypeIcon className="size-4" /> Convert to text
            </span>
          </button>
        </>
      )}

      <div className="my-1 h-px bg-[var(--ws-border)]" />

      {renderSubMenu(
        'insert',
        'Insert',
        <SparklesIcon className="size-4" />,
        <>
          <button
            type="button"
            onClick={() => runAndClose(() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
            className={rowClass}
          >
            <span className="flex items-center gap-2">
              <TableIcon className="size-4" /> Table (3 × 3)
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.commands.insertCallout('info'))} className={rowClass}>
            <span className="flex items-center gap-2">
              <MessageSquareQuoteIcon className="size-4" /> Callout
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.commands.insertPageBreak())} className={rowClass}>
            <span className="flex items-center gap-2">
              <SeparatorHorizontalIcon className="size-4" /> Page break
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(insertFootnote)} className={rowClass}>
            <span className="flex items-center gap-2">
              <BookmarkPlusIcon className="size-4" /> Footnote
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.commands.insertMathBlock())} className={rowClass}>
            <span className="flex items-center gap-2">
              <SigmaIcon className="size-4" /> Math equation
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => editor?.commands.insertChart('bar'))} className={rowClass}>
            <span className="flex items-center gap-2">
              <BarChart3Icon className="size-4" /> Bar chart
            </span>
          </button>
          <button type="button" onClick={() => runAndClose(() => setIsSymbolsOpen(true))} className={rowClass}>
            <span className="flex items-center gap-2">
              <SparklesIcon className="size-4" /> Symbols…
            </span>
          </button>
        </>,
      )}

      <button type="button" onClick={() => runAndClose(() => setIsFindOpen(true))} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <SearchIcon className="size-4" /> Find &amp; Replace
        </span>
        <span className="font-mono text-[12px] opacity-55">⌘F</span>
      </button>
      <button type="button" onClick={() => runAndClose(() => setActiveContextPanel('stats'))} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <InfoIcon className="size-4" /> Word Count
        </span>
      </button>
      <button type="button" onClick={() => runAndClose(() => void handleSaveRevision())} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <HistoryIcon className="size-4" /> Save revision
        </span>
      </button>
      <button type="button" onClick={() => runAndClose(() => setIsPdfExportOpen(true))} className={rowClass}>
        <span className="flex items-center gap-2.5">
          <PrinterIcon className="size-4" /> Export / Print PDF…
        </span>
        <span className="font-mono text-[12px] opacity-55">⌘P</span>
      </button>
    </div>
  );
};
