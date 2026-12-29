'use client';

import {
  AlignLeftIcon,
  BarChart3Icon,
  BookmarkIcon,
  BookmarkPlusIcon,
  BracesIcon,
  CaseSensitiveIcon,
  ChevronRightIcon,
  Code2Icon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  FilePlusIcon,
  FilesIcon,
  GitCompareArrowsIcon,
  HeadingIcon,
  HistoryIcon,
  ImageIcon,
  InfoIcon,
  KeyboardIcon,
  LayoutGridIcon,
  LayoutTemplateIcon,
  Link2Icon,
  ListChecksIcon,
  ListTreeIcon,
  Maximize2Icon,
  PaletteIcon,
  PanelTopIcon,
  PenLineIcon,
  PlusCircleIcon,
  PrinterIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  RotateCcwIcon,
  RulerIcon,
  SearchIcon,
  SeparatorHorizontalIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  TableIcon,
  Trash2Icon,
  TypeIcon,
  Undo2Icon,
  UploadIcon,
  ZoomInIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { ACCEPTED_IMPORT_EXTENSIONS } from '@/lib/code-languages';
import { getDocumentPath } from '@/lib/document-url';
import { createCustomTemplate, createDocument, updateDocument } from '@/lib/documents-api';
import { importDocxFile } from '@/lib/docx-io';
import { parseImportedFile } from '@/lib/importers';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { type ContextPanelId, type NavTab, useDocument } from './document-context';

interface LeftMenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  panel?: ContextPanelId;
  action?: () => void;
  danger?: boolean;
  active?: boolean;
}

const TAB_HEADINGS: Record<NavTab, string> = {
  home: 'Home',
  file: 'File',
  edit: 'Edit',
  insert: 'Insert',
  format: 'Format',
  view: 'View',
  document: 'Document',
  version: 'Version',
  help: 'Help',
};

export const LeftToolDock = () => {
  const router = useRouter();
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevAutoContextRef = useRef<'table' | 'image' | 'code' | null>(null);

  const {
    document: doc,
    activeNavTab,
    activeContextPanel,
    setActiveContextPanel,
    isSuggesting,
    setIsSuggesting,
    setFocusMode,
    resetWorkspace,
    openHistory,
    setIsProofingOpen,
    setIsAccessibilityOpen,
    setIsReferencesOpen,
    setIsPageSetupOpen,
    setIsPdfExportOpen,
  } = useDocument();

  const [isStarred, setIsStarred] = useState(Boolean(doc.isStarred));

  useEffect(() => {
    setIsStarred(Boolean(doc.isStarred));
  }, [doc.isStarred]);

  // Auto-open contextual Table, Image, or Code properties when the user clicks those elements in the page.
  useEffect(() => {
    void version;
    if (!editor || editor.isDestroyed) return;

    const nextObj: 'table' | 'image' | 'code' | null = editor.isActive('table')
      ? 'table'
      : editor.isActive('imageResize') || editor.isActive('image')
        ? 'image'
        : editor.isActive('codeBlock')
          ? 'code'
          : null;

    if (nextObj && nextObj !== prevAutoContextRef.current) {
      prevAutoContextRef.current = nextObj;
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setActiveContextPanel(nextObj);
      }
    } else if (!nextObj && prevAutoContextRef.current !== null) {
      const leaving = prevAutoContextRef.current;
      prevAutoContextRef.current = null;
      if (activeContextPanel === leaving && typeof window !== 'undefined' && window.innerWidth >= 768) {
        setActiveContextPanel('font');
      }
    }
  }, [editor, version, activeContextPanel, setActiveContextPanel]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.name.toLowerCase().endsWith('.docx')) {
        const imported = await importDocxFile(file);
        const created = await createDocument({ title: imported.title, initialContent: imported.html, kind: 'doc' });
        toast.success(`Imported ${imported.title}.docx`);
        router.push(getDocumentPath(created));
        return;
      }
      const rawText = await file.text();
      const parsed = parseImportedFile(file.name, rawText);
      const created = await createDocument({
        title: parsed.title,
        initialContent: parsed.contentHtml,
        kind: parsed.kind,
        language: parsed.language,
      });
      if (parsed.warning) toast.warning(parsed.warning);
      else toast.success(`Imported ${parsed.title}`);
      router.push(getDocumentPath(created));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import file.');
    } finally {
      e.target.value = '';
    }
  };

  const onNewDocument = () => {
    createDocument({ title: 'Untitled Document', initialContent: '' })
      .then((created) => router.push(getDocumentPath(created)))
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Failed to create document.'));
  };

  const onDuplicateDocument = () => {
    const content = editor ? editor.getHTML() : doc.content;
    createDocument({ title: `Copy of ${doc.title}`, initialContent: content, kind: doc.kind, language: doc.language })
      .then((created) => {
        toast.success('Created a copy.');
        router.push(getDocumentPath(created));
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Failed to duplicate document.'));
  };

  const onSaveAsTemplate = async () => {
    if (!editor) return;
    try {
      await createCustomTemplate({ title: `${doc.title} Template`, content: editor.getHTML(), kind: doc.kind });
      toast.success('Saved to Templates.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save template.');
    }
  };

  const onToggleStar = async () => {
    const next = !isStarred;
    setIsStarred(next);
    try {
      await updateDocument(doc.id, { isStarred: next });
      toast.success(next ? 'Added to Starred.' : 'Removed from Starred.');
    } catch {
      setIsStarred(!next);
      toast.error('Could not update star status.');
    }
  };

  const itemsByTab: Record<NavTab, LeftMenuItem[]> = {
    home: [
      { id: 'font', label: 'Text & Font', icon: TypeIcon, panel: 'font' },
      { id: 'paragraph', label: 'Paragraph', icon: AlignLeftIcon, panel: 'paragraph' },
      { id: 'colors', label: 'Colors & Highlight', icon: PaletteIcon, panel: 'colors' },
      { id: 'styles', label: 'Style Gallery', icon: HeadingIcon, panel: 'styles' },
      { id: 'link', label: 'Link', icon: Link2Icon, panel: 'link' },
      { id: 'undo', label: 'Undo', icon: Undo2Icon, action: () => editor?.commands.undo() },
      { id: 'redo', label: 'Redo', icon: Redo2Icon, action: () => editor?.commands.redo() },
    ],
    file: [
      { id: 'new', label: 'New Document', icon: FilePlusIcon, action: onNewDocument },
      { id: 'import', label: 'Import File…', icon: UploadIcon, action: () => fileInputRef.current?.click() },
      { id: 'copy', label: 'Make a Copy', icon: CopyIcon, action: onDuplicateDocument },
      { id: 'rename', label: 'Rename', icon: PenLineIcon, panel: 'rename' },
      { id: 'export', label: 'Export', icon: DownloadIcon, panel: 'export' },
      { id: 'templates', label: 'Templates', icon: LayoutTemplateIcon, panel: 'templates' },
      { id: 'save-tpl', label: 'Save as Template', icon: BookmarkPlusIcon, action: () => void onSaveAsTemplate() },
      {
        id: 'star',
        label: isStarred ? 'Remove Star' : 'Add to Starred',
        icon: StarIcon,
        action: () => void onToggleStar(),
        active: isStarred,
      },
      { id: 'print', label: 'Export / Print PDF…', icon: PrinterIcon, action: () => setIsPdfExportOpen(true) },
      { id: 'trash', label: 'Move to Trash', icon: Trash2Icon, panel: 'trash', danger: true },
    ],
    edit: [
      { id: 'undo', label: 'Undo', icon: Undo2Icon, action: () => editor?.commands.undo() },
      { id: 'redo', label: 'Redo', icon: Redo2Icon, action: () => editor?.commands.redo() },
      { id: 'find', label: 'Find & Replace', icon: SearchIcon, panel: 'find' },
      { id: 'case', label: 'Change Case', icon: CaseSensitiveIcon, panel: 'case' },
      {
        id: 'clear',
        label: 'Clear Formatting',
        icon: RemoveFormattingIcon,
        action: () => {
          editor?.chain().focus().unsetAllMarks().run();
          toast.success('Cleared formatting.');
        },
      },
      {
        id: 'suggesting',
        label: isSuggesting ? 'Stop Suggesting' : 'Suggesting Mode',
        icon: PenLineIcon,
        active: isSuggesting,
        action: () => setIsSuggesting(!isSuggesting),
      },
    ],
    insert: [
      { id: 'table', label: 'Table', icon: TableIcon, panel: 'table' },
      { id: 'image', label: 'Image', icon: ImageIcon, panel: 'image' },
      { id: 'code', label: 'Code Block', icon: Code2Icon, panel: 'code' },
      { id: 'layout-blocks', label: 'Layout Blocks', icon: LayoutGridIcon, panel: 'layout-blocks' },
      { id: 'references', label: 'TOC & Footnotes', icon: BookmarkIcon, panel: 'references' },
      { id: 'visuals', label: 'Charts & Math', icon: BarChart3Icon, panel: 'visuals' },
      { id: 'breaks', label: 'Breaks & Symbols', icon: SeparatorHorizontalIcon, panel: 'breaks' },
      { id: 'covers', label: 'Cover Page', icon: PanelTopIcon, panel: 'covers' },
    ],
    format: [
      { id: 'font', label: 'Font & Size', icon: TypeIcon, panel: 'font' },
      { id: 'paragraph', label: 'Paragraph & Spacing', icon: AlignLeftIcon, panel: 'paragraph' },
      { id: 'lists', label: 'Lists & Numbering', icon: ListChecksIcon, panel: 'lists' },
      { id: 'colors', label: 'Colors & Highlight', icon: PaletteIcon, panel: 'colors' },
      { id: 'styles', label: 'Linked Styles', icon: HeadingIcon, panel: 'styles' },
      { id: 'image', label: 'Image Options', icon: ImageIcon, panel: 'image' },
    ],
    view: [
      { id: 'display', label: 'Display & Rulers', icon: RulerIcon, panel: 'display' },
      { id: 'zoom', label: 'Zoom', icon: ZoomInIcon, panel: 'zoom' },
      { id: 'outline', label: 'Outline', icon: ListTreeIcon, panel: 'outline' },
      { id: 'structure', label: 'Structure', icon: BracesIcon, panel: 'structure' },
      { id: 'focus', label: 'Focus Mode', icon: EyeIcon, action: () => setFocusMode(true) },
      { id: 'reset', label: 'Reset Layout', icon: RotateCcwIcon, action: resetWorkspace },
    ],
    document: [
      { id: 'page-setup', label: 'Page Setup', icon: PanelTopIcon, panel: 'page-setup' },
      { id: 'headers', label: 'Headers & Footers', icon: AlignLeftIcon, action: () => setIsPageSetupOpen(true) },
      { id: 'stats', label: 'Word Count & Stats', icon: InfoIcon, panel: 'stats' },
      { id: 'proofing', label: 'Proofing & Readability', icon: SparklesIcon, action: () => setIsProofingOpen(true) },
      { id: 'accessibility', label: 'Accessibility Check', icon: ShieldCheckIcon, action: () => setIsAccessibilityOpen(true) },
      { id: 'citations', label: 'Citations & Bookmarks', icon: BookmarkIcon, action: () => setIsReferencesOpen(true) },
    ],
    version: [
      { id: 'save-revision', label: 'Save Revision', icon: PlusCircleIcon, panel: 'save-revision' },
      { id: 'versions', label: 'Version History', icon: HistoryIcon, panel: 'versions' },
      { id: 'compare', label: 'Compare Versions', icon: GitCompareArrowsIcon, panel: 'compare' },
      { id: 'full-history', label: 'Full History View', icon: Maximize2Icon, action: openHistory },
    ],
    help: [
      { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: KeyboardIcon, panel: 'shortcuts' },
      { id: 'formats', label: 'Supported Formats', icon: InfoIcon, panel: 'formats' },
    ],
  };

  const items = itemsByTab[activeNavTab];

  return (
    <>
      <input ref={fileInputRef} type="file" accept={`${ACCEPTED_IMPORT_EXTENSIONS},.docx`} onChange={handleImportFile} className="hidden" />

      <aside
        aria-label={`${TAB_HEADINGS[activeNavTab]} menu`}
        className="glass-panel no-scrollbar flex shrink-0 touch-pan-x snap-x flex-row items-center gap-1.5 overflow-x-auto border-t px-2 py-1.5 md:w-[248px] md:flex-col md:items-stretch md:justify-between md:overflow-y-auto md:border-r md:border-t-0 md:px-3 md:py-4 print:hidden"
      >
        <div className="flex flex-row items-center gap-1 md:flex-col md:items-stretch md:gap-1">
          <span className="hidden px-3 pb-2 text-[12.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)] md:block">
            {TAB_HEADINGS[activeNavTab]}
          </span>

          {items.map((item) => {
            const Icon = item.icon;
            const isSelected = item.panel ? activeContextPanel === item.panel : Boolean(item.active);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (item.panel) setActiveContextPanel(item.panel);
                  else item.action?.();
                }}
                className={cn(
                  'relative flex h-10 shrink-0 snap-start items-center justify-between gap-2 rounded-[11px] px-2.5 text-left text-[14px] font-medium transition-colors duration-150 md:h-11 md:w-full md:gap-2.5 md:px-3 md:text-[15px]',
                  isSelected
                    ? 'bg-[var(--accent-soft)] font-semibold text-[#7272AB]'
                    : item.danger
                      ? 'text-[#7899D4] hover:bg-[var(--accent-secondary-soft)]'
                      : 'text-[var(--ws-text-secondary)] hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]',
                )}
              >
                {isSelected && (
                  <span aria-hidden="true" className="absolute left-0 top-2.5 hidden h-6 w-[3px] rounded-r-full bg-[#7272AB] md:block" />
                )}
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="size-[19px] shrink-0 stroke-[1.75]" />
                  <span className="whitespace-nowrap md:truncate">{item.label}</span>
                </span>
                {item.panel && (
                  <ChevronRightIcon
                    className={cn('hidden size-4 shrink-0 opacity-35 md:block', isSelected && 'text-[#7272AB] opacity-80')}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden border-t border-[var(--ws-border)] pt-3 md:block">
          <Link
            href="/"
            className="flex h-11 items-center gap-3 rounded-[11px] px-3 text-[15px] font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]"
          >
            <FilesIcon className="size-[19px] shrink-0 stroke-[1.75]" />
            <span>All Documents</span>
          </Link>
        </div>
      </aside>
    </>
  );
};
