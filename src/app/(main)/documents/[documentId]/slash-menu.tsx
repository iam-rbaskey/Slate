'use client';

import type { Editor } from '@tiptap/core';
import {
  BarChart3Icon,
  ChevronRightSquareIcon,
  Code2Icon,
  Columns2Icon,
  FilePlus2Icon,
  GlobeIcon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  ListTreeIcon,
  MinusIcon,
  QuoteIcon,
  SigmaIcon,
  SplitSquareVerticalIcon,
  SquareIcon,
  TableIcon,
  TypeIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
  run: (editor: Editor) => void;
}

const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'h1',
    label: 'Heading 1',
    description: 'Large section title',
    icon: Heading1Icon,
    keywords: 'heading h1 title',
    run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: 'h2',
    label: 'Heading 2',
    description: 'Medium subsection heading',
    icon: Heading2Icon,
    keywords: 'heading h2 subtitle',
    run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: 'h3',
    label: 'Heading 3',
    description: 'Small heading',
    icon: Heading3Icon,
    keywords: 'heading h3',
    run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'bullet',
    label: 'Bullet list',
    description: 'Unordered bullet points',
    icon: ListIcon,
    keywords: 'bullet list ul',
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'numbered',
    label: 'Numbered list',
    description: 'Ordered list 1, 2, 3',
    icon: ListOrderedIcon,
    keywords: 'numbered ordered list ol',
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    id: 'todo',
    label: 'Checklist',
    description: 'Interactive task items',
    icon: ListTodoIcon,
    keywords: 'task checklist todo checkbox',
    run: (e) => e.chain().focus().toggleTaskList().run(),
  },
  {
    id: 'table',
    label: 'Table (3×3)',
    description: 'Structured table with header',
    icon: TableIcon,
    keywords: 'table grid rows columns',
    run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    id: 'quote',
    label: 'Blockquote',
    description: 'Highlight a quote',
    icon: QuoteIcon,
    keywords: 'quote blockquote',
    run: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    id: 'callout',
    label: 'Callout (Tip)',
    description: 'Highlighted tip box with icon',
    icon: SquareIcon,
    keywords: 'callout note tip warning info box highlight',
    run: (e) => e.chain().focus().insertCallout('tip').run(),
  },
  {
    id: 'callout-warning',
    label: 'Callout (Warning)',
    description: 'Highlighted warning box',
    icon: SquareIcon,
    keywords: 'warning alert callout caution',
    run: (e) => e.chain().focus().insertCallout('warning').run(),
  },
  {
    id: 'cols-2',
    label: '2-Column layout',
    description: 'Side-by-side Notion columns',
    icon: Columns2Icon,
    keywords: 'columns two side grid layout',
    run: (e) => e.chain().focus().insertColumns(2).run(),
  },
  {
    id: 'cols-3',
    label: '3-Column layout',
    description: 'Three side-by-side columns',
    icon: Columns2Icon,
    keywords: 'columns three side grid layout',
    run: (e) => e.chain().focus().insertColumns(3).run(),
  },
  {
    id: 'toggle-heading',
    label: 'Toggle heading',
    description: 'Collapsible H2 section',
    icon: ChevronRightSquareIcon,
    keywords: 'toggle heading collapse h2 section',
    run: (e) => e.chain().focus().insertToggleHeading(2, 'Collapsible heading').run(),
  },
  {
    id: 'embed',
    label: 'Web embed / Bookmark',
    description: 'YouTube, Figma, Loom, or URL card',
    icon: GlobeIcon,
    keywords: 'embed youtube figma loom bookmark link url',
    run: (e) => {
      const url = window.prompt('Paste an https:// URL (YouTube, Loom, Figma, Maps, or webpage):');
      if (url) e.chain().focus().insertEmbed(url).run();
    },
  },
  {
    id: 'textbox',
    label: 'Text box',
    description: 'Bordered editable box',
    icon: TypeIcon,
    keywords: 'text box frame container',
    run: (e) => e.chain().focus().insertTextBox('inline').run(),
  },
  {
    id: 'toggle',
    label: 'Collapsible toggle',
    description: 'Expand/collapse section',
    icon: ChevronRightSquareIcon,
    keywords: 'toggle collapse details accordion',
    run: (e) => e.chain().focus().insertToggleSection('Click to expand').run(),
  },
  {
    id: 'code',
    label: 'Code block',
    description: 'Formatted code snippet',
    icon: Code2Icon,
    keywords: 'code snippet pre',
    run: (e) => e.chain().focus().toggleCodeBlock().run(),
  },
  {
    id: 'math',
    label: 'Math equation',
    description: 'LaTeX block formula',
    icon: SigmaIcon,
    keywords: 'math latex equation katex formula',
    run: (e) => e.chain().focus().insertMathBlock().run(),
  },
  {
    id: 'chart',
    label: 'Bar chart',
    description: 'Editable SVG chart',
    icon: BarChart3Icon,
    keywords: 'chart graph bar line pie data',
    run: (e) => e.chain().focus().insertChart('bar').run(),
  },
  {
    id: 'toc',
    label: 'Table of Contents',
    description: 'Live linked heading index',
    icon: ListTreeIcon,
    keywords: 'toc table of contents outline index',
    run: (e) => e.chain().focus().insertTableOfContents().run(),
  },
  {
    id: 'divider',
    label: 'Divider line',
    description: 'Horizontal rule',
    icon: MinusIcon,
    keywords: 'divider hr line separator',
    run: (e) => e.chain().focus().setHorizontalRule().run(),
  },
  {
    id: 'pagebreak',
    label: 'Page break',
    description: 'Start a new printed page',
    icon: FilePlus2Icon,
    keywords: 'page break print',
    run: (e) => e.chain().focus().insertPageBreak().run(),
  },
  {
    id: 'section',
    label: 'Section break',
    description: 'New layout section',
    icon: SplitSquareVerticalIcon,
    keywords: 'section break landscape columns',
    run: (e) => e.chain().focus().insertSectionBreak({ orientation: 'landscape', columns: 1 }).run(),
  },
];

export const SlashCommandMenu = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);

  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);

  const slashState = useMemo(() => {
    void version;
    if (!editor || editor.isDestroyed) return null;
    const { selection } = editor.state;
    if (!selection.empty) return null;
    const { $from } = selection;
    if (!$from.parent.isTextblock || $from.parent.type.name === 'codeBlock') return null;

    const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\0', '\0');
    const match = textBefore.match(/(?:^|\s)\/([a-z0-9]*)$/i);
    if (!match) return null;

    const slashPos = $from.pos - match[1].length - 1;
    if (dismissedAt === slashPos) return null;

    try {
      const coords = editor.view.coordsAtPos($from.pos);
      return { query: match[1].toLowerCase(), from: slashPos, to: $from.pos, top: coords.bottom + 6, left: coords.left };
    } catch {
      return null;
    }
  }, [editor, version, dismissedAt]);

  const filtered = useMemo(() => {
    if (!slashState) return [];
    if (!slashState.query) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter((item) => item.label.toLowerCase().includes(slashState.query) || item.keywords.includes(slashState.query));
  }, [slashState]);

  useEffect(() => {
    setActiveIndex(0);
  }, [slashState?.query]);

  useEffect(() => {
    if (!editor || !slashState || filtered.length === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setDismissedAt(slashState.from);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = filtered[activeIndex] ?? filtered[0];
        if (item) {
          editor.chain().focus().deleteRange({ from: slashState.from, to: slashState.to }).run();
          item.run(editor);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [editor, slashState, filtered, activeIndex]);

  if (!editor || !slashState || filtered.length === 0) return null;

  return (
    <div
      style={{
        top: Math.min(window.innerHeight - 300, slashState.top),
        left: Math.min(window.innerWidth - 270, Math.max(12, slashState.left)),
      }}
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-40 max-h-72 w-64 overflow-y-auto rounded-lg border bg-white p-1.5 shadow-xl print:hidden"
    >
      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Insert block</div>
      {filtered.map((item, idx) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              editor.chain().focus().deleteRange({ from: slashState.from, to: slashState.to }).run();
              item.run(editor);
            }}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition',
              idx === activeIndex ? 'bg-indigo-50 text-indigo-900' : 'text-slate-700 hover:bg-slate-50',
            )}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded border bg-white text-slate-600">
              <Icon className="size-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium">{item.label}</span>
              <span className="block truncate text-[10px] text-slate-500">{item.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
