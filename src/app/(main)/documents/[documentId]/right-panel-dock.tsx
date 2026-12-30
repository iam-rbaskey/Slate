'use client';

import { format, formatDistanceToNow } from 'date-fns';
import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ArrowDownIcon,
  ArrowDownToLineIcon,
  ArrowLeftToLineIcon,
  ArrowRightToLineIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ArrowUpToLineIcon,
  BarChart3Icon,
  BoldIcon,
  BookmarkPlusIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  Code2Icon,
  CodeIcon,
  Columns2Icon,
  CopyIcon,
  DownloadIcon,
  FileTextIcon,
  GitBranchPlusIcon,
  GlobeIcon,
  HeadingIcon,
  IndentDecreaseIcon,
  IndentIncreaseIcon,
  ItalicIcon,
  LayoutTemplateIcon,
  Link2Icon,
  ListChecksIcon,
  ListIcon,
  ListOrderedIcon,
  ListTreeIcon,
  Loader2Icon,
  MergeIcon,
  MessageSquareQuoteIcon,
  MinusIcon,
  PaletteIcon,
  PinIcon,
  PlusIcon,
  RemoveFormattingIcon,
  RotateCcwIcon,
  RotateCwIcon,
  Rows2Icon,
  SeparatorHorizontalIcon,
  SigmaIcon,
  SparklesIcon,
  SplitIcon,
  SquareIcon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
  TagIcon,
  Trash2Icon,
  UnderlineIcon,
  UploadIcon,
  XIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { DEFAULT_SELECTION_COLOR, useSelectionColor } from '@/components/app-bootstrap';
import { DiffStatBar, DiffViewer } from '@/components/diff-viewer';
import { ColorSwatchPicker } from '@/components/ui/color-swatch-popover';
import { ThemedSelect } from '@/components/ui/themed-select';
import { templates } from '@/constants/templates';
import { getHtmlWithAutoPageBreaks } from '@/extensions/pagination';
import type { TableBorderStyle, TableTheme } from '@/extensions/table-cell-bg';
import { CODE_LANGUAGES } from '@/lib/code-languages';
import { getDocumentPath } from '@/lib/document-url';
import {
  createDocument,
  deleteDocument,
  getVersionDiff,
  getVersionFull,
  listCustomTemplates,
  restoreVersion,
  saveVersion,
  updateVersionMeta,
} from '@/lib/documents-api';
import { exportHtmlToDocx, exportHtmlToOdt } from '@/lib/docx-io';
import { computeDocumentStats, htmlToRtf } from '@/lib/exporters';
import { FONT_OPTIONS, ensureGoogleFontLoaded, getFontDisplayLabel } from '@/lib/google-fonts';
import { uploadImageToStorage } from '@/lib/image-compress';
import { htmlToMarkdown } from '@/lib/importers';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/lib/plans';
import { type TextCaseMode, transformTextCase } from '@/lib/text-case';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import type { CustomTemplate, DiffMode, VersionDiffResponse } from '@/types/document';
import { COVER_PAGES, type DocStatus, PAPER_DIMENSIONS, type PaperSize, getPageDimensions } from '@/types/page-settings';

import { type ContextPanelId, useDocument } from './document-context';

const PANEL_TITLES: Record<ContextPanelId, string> = {
  font: 'Text & Font',
  paragraph: 'Paragraph',
  colors: 'Colors & Highlight',
  styles: 'Style Gallery',
  link: 'Link',
  export: 'Export',
  templates: 'Templates',
  rename: 'Rename',
  trash: 'Move to Trash',
  find: 'Find & Replace',
  case: 'Change Case',
  table: 'Table',
  image: 'Image',
  code: 'Code Block',
  'layout-blocks': 'Layout Blocks',
  references: 'TOC & Footnotes',
  visuals: 'Charts & Math',
  breaks: 'Breaks & Symbols',
  covers: 'Cover Page',
  lists: 'Lists & Numbering',
  display: 'Display & Rulers',
  zoom: 'Zoom',
  outline: 'Outline',
  structure: 'Structure',
  'page-setup': 'Page Setup',
  headers: 'Headers & Footers',
  stats: 'Word Count & Stats',
  'save-revision': 'Save Revision',
  versions: 'Version History',
  compare: 'Compare Versions',
  shortcuts: 'Keyboard Shortcuts',
  formats: 'Supported Formats',
};

const FONT_SIZES = [11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 40, 48, 64];

function sanitizeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'document';
}

const fieldClass =
  'h-10 w-full rounded-[11px] bg-[var(--control-bg)] px-3 text-[15px] text-[var(--ws-text)] transition-colors duration-150 placeholder:text-[var(--ws-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#7272AB]/30';

const rowBtnClass =
  'flex h-11 w-full items-center gap-3 rounded-[11px] bg-[var(--control-bg)] px-3.5 text-left text-[15px] font-medium text-[var(--ws-text)] transition-colors duration-150 hover:bg-[var(--control-hover)]';

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <h4 className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">{children}</h4>
);

const ToggleTile = ({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={cn(
      'flex h-10 flex-1 items-center justify-center rounded-[10px] bg-[var(--control-bg)] text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)] disabled:opacity-35',
      active && 'bg-[#7272AB] text-[#FCFCFC] hover:bg-[#7272AB]/90 hover:text-[#FCFCFC]',
    )}
  >
    {children}
  </button>
);

const SwitchRow = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (val: boolean) => void }) => (
  <label className="flex h-11 cursor-pointer items-center justify-between rounded-[11px] bg-[var(--control-bg)] px-3.5 text-[15px] font-medium text-[var(--ws-text)] transition-colors hover:bg-[var(--control-hover)]">
    <span>{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 rounded-full transition-colors duration-150',
        checked ? 'bg-[#7272AB]' : 'bg-[var(--ws-border-strong)]',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 size-5 rounded-full bg-[#FCFCFC] shadow-sm transition-transform duration-150',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  </label>
);

function matchFontValue(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  const primary = clean.replace(/["']/g, '').split(',')[0].trim().toLowerCase();
  const match = FONT_OPTIONS.find(
    (f) =>
      f.value === clean || f.label.toLowerCase() === primary || f.value.replace(/["']/g, '').split(',')[0].trim().toLowerCase() === primary,
  );
  return match ? match.value : clean;
}

const FontPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { pageSettings } = useDocument();
  const [selectionColor, updateSelectionColor] = useSelectionColor();

  const resolvedFont = useMemo(() => {
    void version;
    const ds = pageSettings.documentStyles;
    const fallbackForNode = (nodeTypeName: string, level?: number): string => {
      if (nodeTypeName === 'codeBlock') return 'JetBrains Mono';
      if (nodeTypeName === 'heading' && level === 1) return ds.h1.fontFamily || ds.normal.fontFamily || 'Inter';
      if (nodeTypeName === 'heading' && level === 2) return ds.h2.fontFamily || ds.normal.fontFamily || 'Inter';
      if (nodeTypeName === 'heading' && level === 3) return ds.h3.fontFamily || ds.normal.fontFamily || 'Inter';
      if (nodeTypeName === 'blockquote') return ds.quote.fontFamily || 'Georgia';
      return ds.normal.fontFamily || 'Inter';
    };

    if (!editor || editor.isDestroyed) {
      return { value: matchFontValue(ds.normal.fontFamily || 'Inter'), placeholder: 'Select font…', customFont: null as string | null };
    }

    const { from, to, empty, $from } = editor.state.selection;
    if (!empty) {
      const found = new Set<string>();
      editor.state.doc.nodesBetween(from, to, (node, pos) => {
        if (!node.isText || !node.textContent) return;
        const mark = node.marks.find((m) => m.type.name === 'textStyle');
        const explicit = typeof mark?.attrs?.fontFamily === 'string' ? mark.attrs.fontFamily.trim() : '';
        if (explicit) {
          found.add(matchFontValue(explicit));
        } else {
          const parent = editor.state.doc.resolve(pos).parent;
          const level = typeof parent.attrs?.level === 'number' ? parent.attrs.level : undefined;
          found.add(matchFontValue(fallbackForNode(parent.type.name, level)));
        }
      });

      if (found.size > 1) {
        return { value: '', placeholder: 'Mixed fonts', customFont: null as string | null };
      }
      if (found.size === 1) {
        const single = Array.from(found)[0];
        const inPresets = FONT_OPTIONS.some((f) => f.value === single);
        return { value: single, placeholder: 'Select font…', customFont: inPresets ? null : single };
      }
    }

    const storedMark = editor.state.storedMarks?.find((m) => m.type.name === 'textStyle');
    const storedFont = typeof storedMark?.attrs?.fontFamily === 'string' ? storedMark.attrs.fontFamily.trim() : '';
    const attrFont = String(editor.getAttributes('textStyle').fontFamily || '').trim();
    const raw =
      storedFont ||
      attrFont ||
      fallbackForNode($from.parent.type.name, typeof $from.parent.attrs?.level === 'number' ? $from.parent.attrs.level : undefined);
    const matched = matchFontValue(raw);
    const inPresets = FONT_OPTIONS.some((f) => f.value === matched);
    return { value: matched, placeholder: 'Select font…', customFont: inPresets || !matched ? null : matched };
  }, [editor, version, pageSettings.documentStyles]);

  const rawSize = String(editor?.getAttributes('textStyle').fontSize || '18px');
  const numericSize = Number.parseInt(rawSize, 10) || 18;
  const activeStyle = editor?.isActive('heading', { level: 1 })
    ? 'h1'
    : editor?.isActive('heading', { level: 2 })
      ? 'h2'
      : editor?.isActive('heading', { level: 3 })
        ? 'h3'
        : editor?.isActive('blockquote')
          ? 'quote'
          : editor?.isActive('codeBlock')
            ? 'code'
            : 'p';

  const setFontSize = (size: number) => {
    editor
      ?.chain()
      .focus()
      .setFontSize(`${Math.max(8, Math.min(120, size))}px`)
      .run();
  };

  const applyStyle = (style: string) => {
    if (!editor) return;
    if (style === 'p') editor.chain().focus().setParagraph().run();
    else if (style === 'h1') editor.chain().focus().toggleHeading({ level: 1 }).run();
    else if (style === 'h2') editor.chain().focus().toggleHeading({ level: 2 }).run();
    else if (style === 'h3') editor.chain().focus().toggleHeading({ level: 3 }).run();
    else if (style === 'quote') editor.chain().focus().toggleBlockquote().run();
    else if (style === 'code') editor.chain().focus().toggleCodeBlock().run();
  };

  const fontOptions = useMemo(() => {
    const base = FONT_OPTIONS.map((f) => ({ value: f.value, label: f.label, style: { fontFamily: f.value } }));
    if (resolvedFont.customFont && !base.some((f) => f.value === resolvedFont.customFont)) {
      base.unshift({
        value: resolvedFont.customFont,
        label: getFontDisplayLabel(resolvedFont.customFont),
        style: { fontFamily: resolvedFont.customFont },
      });
    }
    return base;
  }, [resolvedFont.customFont]);

  return (
    <div className="space-y-6 p-5">
      <section className="space-y-2.5">
        <SectionLabel>Typeface</SectionLabel>
        <ThemedSelect
          ariaLabel="Font family"
          value={resolvedFont.value}
          placeholder={resolvedFont.placeholder}
          onValueChange={(val) => {
            ensureGoogleFontLoaded(val);
            editor?.chain().focus().setFontFamily(val).run();
          }}
          options={fontOptions}
        />

        <div className="grid grid-cols-[1fr_92px] gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Decrease font size"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setFontSize(numericSize - 1)}
              className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--control-bg)] text-[var(--ws-text)] hover:bg-[var(--control-hover)]"
            >
              <MinusIcon className="size-4" />
            </button>
            <input
              type="number"
              aria-label="Font size"
              value={numericSize}
              onChange={(e) => setFontSize(Number(e.target.value) || 18)}
              className="h-10 min-w-0 flex-1 rounded-[10px] bg-[var(--control-bg)] text-center text-[15px] font-semibold text-[var(--ws-text)] focus:outline-none focus:ring-2 focus:ring-[#7272AB]/30"
            />
            <button
              type="button"
              aria-label="Increase font size"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setFontSize(numericSize + 1)}
              className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--control-bg)] text-[var(--ws-text)] hover:bg-[var(--control-hover)]"
            >
              <PlusIcon className="size-4" />
            </button>
          </div>
          <ThemedSelect
            ariaLabel="Preset font size"
            value={FONT_SIZES.includes(numericSize) ? String(numericSize) : ''}
            placeholder="Size"
            onValueChange={(v) => setFontSize(Number(v))}
            options={FONT_SIZES.map((s) => ({ value: String(s), label: `${s} px` }))}
          />
        </div>
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Text Style</SectionLabel>
        <ThemedSelect
          ariaLabel="Paragraph style"
          value={activeStyle}
          onValueChange={applyStyle}
          options={[
            { value: 'p', label: 'Normal text' },
            { value: 'h1', label: 'Heading 1' },
            { value: 'h2', label: 'Heading 2' },
            { value: 'h3', label: 'Heading 3' },
            { value: 'quote', label: 'Quote' },
            { value: 'code', label: 'Code block' },
          ]}
        />

        <div className="flex gap-1.5">
          <ToggleTile
            label="Bold (⌘B)"
            active={Boolean(editor?.isActive('bold'))}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <BoldIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Italic (⌘I)"
            active={Boolean(editor?.isActive('italic'))}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <ItalicIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Underline (⌘U)"
            active={Boolean(editor?.isActive('underline'))}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Strikethrough"
            active={Boolean(editor?.isActive('strike'))}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          >
            <StrikethroughIcon className="size-[18px]" />
          </ToggleTile>
        </div>

        <div className="flex gap-1.5">
          <ToggleTile
            label="Inline code"
            active={Boolean(editor?.isActive('code'))}
            onClick={() => editor?.chain().focus().toggleCode().run()}
          >
            <CodeIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Superscript"
            active={Boolean(editor?.isActive('superscript'))}
            onClick={() => editor?.chain().focus().toggleSuperscript().run()}
          >
            <SuperscriptIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Subscript"
            active={Boolean(editor?.isActive('subscript'))}
            onClick={() => editor?.chain().focus().toggleSubscript().run()}
          >
            <SubscriptIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Clear formatting" onClick={() => editor?.chain().focus().unsetAllMarks().run()}>
            <RemoveFormattingIcon className="size-[18px]" />
          </ToggleTile>
        </div>
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Color</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          <ColorSwatchPicker
            label="Text"
            value={String(editor?.getAttributes('textStyle').color || '#111111')}
            mode="text"
            onChange={(hex) => editor?.chain().focus().setColor(hex).run()}
          />
          <ColorSwatchPicker
            label="Highlight"
            value={String(editor?.getAttributes('highlight').color || '')}
            mode="highlight"
            onChange={(hex) =>
              hex ? editor?.chain().focus().toggleHighlight({ color: hex }).run() : editor?.chain().focus().unsetHighlight().run()
            }
          />
        </div>
        <ColorSwatchPicker
          label="Selection color"
          value={selectionColor}
          mode="selection"
          onChange={updateSelectionColor}
          onReset={() => updateSelectionColor(DEFAULT_SELECTION_COLOR)}
        />
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Alignment</SectionLabel>
        <div className="flex gap-1.5">
          <ToggleTile
            label="Align left"
            active={Boolean(editor?.isActive({ textAlign: 'left' }))}
            onClick={() => editor?.chain().focus().setTextAlign('left').run()}
          >
            <AlignLeftIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Align center"
            active={Boolean(editor?.isActive({ textAlign: 'center' }))}
            onClick={() => editor?.chain().focus().setTextAlign('center').run()}
          >
            <AlignCenterIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Align right"
            active={Boolean(editor?.isActive({ textAlign: 'right' }))}
            onClick={() => editor?.chain().focus().setTextAlign('right').run()}
          >
            <AlignRightIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Justify"
            active={Boolean(editor?.isActive({ textAlign: 'justify' }))}
            onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
          >
            <AlignJustifyIcon className="size-[18px]" />
          </ToggleTile>
        </div>
      </section>
    </div>
  );
};

const ParagraphPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);

  return (
    <div className="space-y-6 p-5">
      <section className="space-y-2.5">
        <SectionLabel>Alignment</SectionLabel>
        <div className="flex gap-1.5">
          <ToggleTile
            label="Left"
            active={Boolean(editor?.isActive({ textAlign: 'left' }))}
            onClick={() => editor?.chain().focus().setTextAlign('left').run()}
          >
            <AlignLeftIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Center"
            active={Boolean(editor?.isActive({ textAlign: 'center' }))}
            onClick={() => editor?.chain().focus().setTextAlign('center').run()}
          >
            <AlignCenterIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Right"
            active={Boolean(editor?.isActive({ textAlign: 'right' }))}
            onClick={() => editor?.chain().focus().setTextAlign('right').run()}
          >
            <AlignRightIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Justify"
            active={Boolean(editor?.isActive({ textAlign: 'justify' }))}
            onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
          >
            <AlignJustifyIcon className="size-[18px]" />
          </ToggleTile>
        </div>
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Line Spacing</SectionLabel>
        <ThemedSelect
          ariaLabel="Line spacing"
          value="1.6"
          placeholder="Spacing"
          onValueChange={(val) => editor?.chain().focus().setLineHeight(val).run()}
          options={[
            { value: '1', label: 'Single (1.0×)' },
            { value: '1.25', label: 'Tight (1.25×)' },
            { value: '1.5', label: 'Comfortable (1.5×)' },
            { value: '1.6', label: 'Default (1.6×)' },
            { value: '1.8', label: 'Relaxed (1.8×)' },
            { value: '2', label: 'Double (2.0×)' },
          ]}
        />
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Indentation</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => editor?.chain().focus().outdent().run()} className={rowBtnClass}>
            <IndentDecreaseIcon className="size-[18px]" /> Outdent
          </button>
          <button type="button" onClick={() => editor?.chain().focus().indent().run()} className={rowBtnClass}>
            <IndentIncreaseIcon className="size-[18px]" /> Indent
          </button>
        </div>
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Lists</SectionLabel>
        <div className="flex gap-1.5">
          <ToggleTile
            label="Bullet list"
            active={Boolean(editor?.isActive('bulletList'))}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <ListIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Numbered list"
            active={Boolean(editor?.isActive('orderedList'))}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrderedIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile
            label="Checklist"
            active={Boolean(editor?.isActive('taskList'))}
            onClick={() => editor?.chain().focus().toggleTaskList().run()}
          >
            <ListChecksIcon className="size-[18px]" />
          </ToggleTile>
        </div>
      </section>
    </div>
  );
};

const ColorsPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);
  const [selectionColor, updateSelectionColor] = useSelectionColor();

  return (
    <div className="space-y-6 p-5">
      <section className="space-y-2.5">
        <SectionLabel>Text Color</SectionLabel>
        <ColorSwatchPicker
          label="Choose color"
          value={String(editor?.getAttributes('textStyle').color || '#111111')}
          mode="text"
          onChange={(hex) => editor?.chain().focus().setColor(hex).run()}
        />
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Highlight</SectionLabel>
        <ColorSwatchPicker
          label="Choose highlight"
          value={String(editor?.getAttributes('highlight').color || '')}
          mode="highlight"
          onChange={(hex) =>
            hex ? editor?.chain().focus().toggleHighlight({ color: hex }).run() : editor?.chain().focus().unsetHighlight().run()
          }
        />
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Selection Color</SectionLabel>
        <ColorSwatchPicker
          label="Choose selection"
          value={selectionColor}
          mode="selection"
          onChange={updateSelectionColor}
          onReset={() => updateSelectionColor(DEFAULT_SELECTION_COLOR)}
        />
      </section>

      <div className="border-t border-[var(--ws-border)] pt-5">
        <button type="button" onClick={() => editor?.chain().focus().unsetAllMarks().run()} className={rowBtnClass}>
          <RemoveFormattingIcon className="size-[18px]" /> Clear formatting
        </button>
      </div>
    </div>
  );
};

const StylesPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const { setIsStylesOpen } = useDocument();

  return (
    <div className="space-y-3 p-5">
      <SectionLabel>Quick Styles</SectionLabel>
      <div className="space-y-2">
        <button type="button" onClick={() => editor?.chain().focus().setParagraph().run()} className={rowBtnClass}>
          <span className="text-[16px] font-normal">Normal text</span>
        </button>
        <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} className={rowBtnClass}>
          <span className="text-[20px] font-bold">Heading 1</span>
        </button>
        <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className={rowBtnClass}>
          <span className="text-[18px] font-semibold">Heading 2</span>
        </button>
        <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} className={rowBtnClass}>
          <span className="text-[16px] font-semibold opacity-85">Heading 3</span>
        </button>
        <button type="button" onClick={() => editor?.chain().focus().toggleBlockquote().run()} className={rowBtnClass}>
          <span className="text-[15.5px] italic opacity-80">Quote</span>
        </button>
      </div>

      <div className="border-t border-[var(--ws-border)] pt-4">
        <button type="button" onClick={() => setIsStylesOpen(true)} className={rowBtnClass}>
          <PaletteIcon className="size-[18px] text-[#7272AB]" /> Customize Linked Styles…
        </button>
      </div>
    </div>
  );
};

const LinkPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);
  const [url, setUrl] = useState('');

  useEffect(() => {
    setUrl(String(editor?.getAttributes('link').href ?? ''));
  }, [editor]);

  const apply = () => {
    if (!editor) return;
    if (!url.trim()) editor.chain().focus().unsetLink().run();
    else editor.chain().focus().setLink({ href: url.trim() }).run();
    toast.success(url.trim() ? 'Link saved.' : 'Link removed.');
  };

  return (
    <div className="space-y-4 p-5">
      <SectionLabel>Link URL</SectionLabel>
      <input
        type="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && apply()}
        placeholder="https://example.com"
        className={fieldClass}
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={apply}
          className="flex h-10 flex-1 items-center justify-center gap-2 rounded-[11px] bg-[#7272AB] text-[15px] font-medium text-[#FCFCFC] hover:opacity-90"
        >
          <Link2Icon className="size-[17px]" /> Apply Link
        </button>
        {editor?.isActive('link') && (
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().unsetLink().run();
              setUrl('');
            }}
            className="h-10 rounded-[11px] bg-[var(--control-bg)] px-3.5 text-[15px] font-medium text-[#7899D4] hover:bg-[var(--accent-secondary-soft)]"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
};

const ExportPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const { document: doc, leftMargin, rightMargin, pageSettings, setIsPdfExportOpen } = useDocument();
  const baseName = sanitizeFileName(doc.title);

  const download = (blob: Blob, name: string) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 100);
  };

  const exports = [
    {
      label: 'Word (.docx)',
      run: async () =>
        editor &&
        download(
          await exportHtmlToDocx(getHtmlWithAutoPageBreaks(editor), doc.title, { leftMargin, rightMargin, pageSettings }),
          `${baseName}.docx`,
        ),
    },
    {
      label: 'OpenDocument (.odt)',
      run: async () => editor && download(await exportHtmlToOdt(editor.getHTML(), doc.title), `${baseName}.odt`),
    },
    {
      label: 'Rich Text (.rtf)',
      run: () => editor && download(new Blob([htmlToRtf(editor.getHTML(), doc.title)], { type: 'application/rtf' }), `${baseName}.rtf`),
    },
    {
      label: 'Markdown (.md)',
      run: () => editor && download(new Blob([htmlToMarkdown(editor.getHTML())], { type: 'text/markdown' }), `${baseName}.md`),
    },
    {
      label: 'JSON (.json)',
      run: () =>
        editor && download(new Blob([JSON.stringify(editor.getJSON(), null, 2)], { type: 'application/json' }), `${baseName}.json`),
    },
    { label: 'HTML (.html)', run: () => editor && download(new Blob([editor.getHTML()], { type: 'text/html' }), `${baseName}.html`) },
    { label: 'Plain Text (.txt)', run: () => editor && download(new Blob([editor.getText()], { type: 'text/plain' }), `${baseName}.txt`) },
    { label: 'PDF (.pdf) — Options…', run: () => setIsPdfExportOpen(true) },
  ];

  return (
    <div className="space-y-2 p-5">
      <SectionLabel>Download As</SectionLabel>
      <div className="space-y-1.5 pt-1">
        {exports.map((ex) => (
          <button key={ex.label} type="button" onClick={() => void ex.run()} className={rowBtnClass}>
            <DownloadIcon className="size-[18px] text-[#7272AB]" />
            {ex.label}
          </button>
        ))}
      </div>
    </div>
  );
};

const RenamePanel = () => {
  const { document: doc, savePatch, setTitleLocal } = useDocument();
  const [val, setVal] = useState(doc.title);

  useEffect(() => {
    setVal(doc.title);
  }, [doc.title]);

  const submit = () => {
    const trimmed = val.trim() || 'Untitled Document';
    setTitleLocal(trimmed);
    void savePatch({ title: trimmed });
    toast.success('Document renamed.');
  };

  return (
    <div className="space-y-4 p-5">
      <SectionLabel>Document Title</SectionLabel>
      <input value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} className={fieldClass} />
      <button
        type="button"
        onClick={submit}
        className="h-10 w-full rounded-[11px] bg-[#7272AB] text-[15px] font-medium text-[#FCFCFC] hover:opacity-90"
      >
        Save Title
      </button>
    </div>
  );
};

const TrashPanel = () => {
  const router = useRouter();
  const { document: doc } = useDocument();
  const [busy, setBusy] = useState(false);

  const moveToTrash = async () => {
    setBusy(true);
    try {
      await deleteDocument(doc.id);
      toast.success('Moved to Trash.');
      router.push('/');
    } catch {
      toast.error('Could not move document to Trash.');
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 p-5">
      <p className="text-[15px] leading-relaxed text-[var(--ws-text-secondary)]">
        Move &ldquo;{doc.title}&rdquo; to Trash? You can restore it anytime from your workspace.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() => void moveToTrash()}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-[11px] bg-[#7899D4] text-[15px] font-semibold text-[#000000] hover:opacity-90 disabled:opacity-50"
      >
        <Trash2Icon className="size-[18px]" />
        Move to Trash
      </button>
    </div>
  );
};

const FindPanel = () => {
  const { setIsFindOpen } = useDocument();
  return (
    <div className="space-y-4 p-5">
      <p className="text-[15px] text-[var(--ws-text-secondary)]">Search and replace text across this document (⌘F).</p>
      <button
        type="button"
        onClick={() => setIsFindOpen(true)}
        className="h-11 w-full rounded-[11px] bg-[#7272AB] text-[15px] font-medium text-[#FCFCFC] hover:opacity-90"
      >
        Open Find &amp; Replace
      </button>
    </div>
  );
};

const CasePanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const apply = (mode: TextCaseMode) => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) {
      toast.info('Select text first.');
      return;
    }
    const text = editor.state.doc.textBetween(from, to, '\n');
    editor.chain().focus().insertContentAt({ from, to }, transformTextCase(text, mode)).run();
  };

  return (
    <div className="space-y-2 p-5">
      <SectionLabel>Selected Text</SectionLabel>
      <button type="button" onClick={() => apply('sentence')} className={rowBtnClass}>
        Sentence case
      </button>
      <button type="button" onClick={() => apply('lower')} className={rowBtnClass}>
        lowercase
      </button>
      <button type="button" onClick={() => apply('upper')} className={rowBtnClass}>
        UPPERCASE
      </button>
      <button type="button" onClick={() => apply('title')} className={rowBtnClass}>
        Title Case
      </button>
    </div>
  );
};

const ListsPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  return (
    <div className="space-y-2 p-5">
      <SectionLabel>List Styles</SectionLabel>
      <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className={rowBtnClass}>
        <ListIcon className="size-[18px]" /> Bulleted List
      </button>
      <button
        type="button"
        onClick={() => editor?.chain().focus().toggleBulletList().setListStyleType('bulletList', 'check').run()}
        className={rowBtnClass}
      >
        <ListChecksIcon className="size-[18px]" /> Checkmark List
      </button>
      <button
        type="button"
        onClick={() => editor?.chain().focus().toggleOrderedList().setListStyleType('orderedList', 'decimal').run()}
        className={rowBtnClass}
      >
        <ListOrderedIcon className="size-[18px]" /> Numbered (1, 2, 3)
      </button>
      <button
        type="button"
        onClick={() => editor?.chain().focus().toggleOrderedList().setListStyleType('orderedList', 'upper-roman').run()}
        className={rowBtnClass}
      >
        Roman (I, II, III)
      </button>
      <button
        type="button"
        onClick={() => editor?.chain().focus().toggleOrderedList().setListStyleType('orderedList', 'legal').run()}
        className={rowBtnClass}
      >
        Legal (1.1.1)
      </button>
    </div>
  );
};

const TablePanel = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);
  const [insertRows, setInsertRows] = useState(3);
  const [insertCols, setInsertCols] = useState(3);
  const [withHeader, setWithHeader] = useState(true);
  const inTable = Boolean(editor?.isActive('table'));

  const tableAttrs = inTable && editor ? editor.getAttributes('table') : {};
  const cellAttrs = inTable && editor ? { ...editor.getAttributes('tableCell'), ...editor.getAttributes('tableHeader') } : {};
  const tableTheme = (tableAttrs.tableTheme as TableTheme | undefined) || 'default';
  const tableWidth = String(tableAttrs.tableWidth || '100%');
  const vAlign = String(cellAttrs.verticalAlign || 'top');
  const borderWidth = String(cellAttrs.borderWidth || '1');
  const borderStyle = (cellAttrs.borderStyle as TableBorderStyle | undefined) || 'solid';
  const borderColor = String(cellAttrs.borderColor || '#000000');
  const padding = String(cellAttrs.cellPadding || '6px 8px');
  const cellBg = String(cellAttrs.backgroundColor || '');

  const getCurrentTable = () => {
    if (!editor) return null;
    const { $from } = editor.state.selection;
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      if (node.type.name === 'table') {
        return {
          tablePos: $from.before(d),
          tableNode: node,
          rowIndex: d + 1 <= $from.depth ? $from.index(d) : -1,
          colIndex: d + 2 <= $from.depth ? $from.index(d + 1) : 0,
        };
      }
    }
    return null;
  };

  const applyCellAttrsToScope = (attrs: Record<string, unknown>, scope: 'cell' | 'row' | 'table') => {
    if (!editor) return;
    if (scope === 'cell') {
      const chain = editor.chain().focus();
      Object.entries(attrs).forEach(([k, v]) => chain.setCellAttribute(k, v));
      chain.run();
      return;
    }
    const found = getCurrentTable();
    if (!found) return;
    const { tablePos, tableNode, rowIndex } = found;
    let tr = editor.state.tr;
    let offset = tablePos + 1;
    for (let r = 0; r < tableNode.childCount; r++) {
      const row = tableNode.child(r);
      if (scope === 'table' || r === rowIndex) {
        let cellOffset = offset + 1;
        for (let c = 0; c < row.childCount; c++) {
          const cell = row.child(c);
          tr = tr.setNodeMarkup(cellOffset, undefined, { ...cell.attrs, ...attrs });
          cellOffset += cell.nodeSize;
        }
      }
      offset += row.nodeSize;
    }
    editor.view.dispatch(tr);
  };

  const setCurrentRowHeight = (px: number) => {
    if (!editor) return;
    const found = getCurrentTable();
    if (!found || found.rowIndex < 0) return;
    const { tablePos, tableNode, rowIndex } = found;
    let offset = tablePos + 1;
    for (let r = 0; r < rowIndex; r++) offset += tableNode.child(r).nodeSize;
    const row = tableNode.child(rowIndex);
    const clamped = Math.max(28, Math.min(600, Math.round(px)));
    editor.view.dispatch(editor.state.tr.setNodeMarkup(offset, undefined, { ...row.attrs, rowHeight: clamped }));
  };

  const distributeColumns = () => {
    if (!editor) return;
    const found = getCurrentTable();
    if (!found) return;
    const { tablePos, tableNode } = found;
    const colCount = Math.max(1, tableNode.child(0).childCount);
    const equalWidth = Math.floor(680 / colCount);
    let tr = editor.state.tr;
    let offset = tablePos + 1;
    for (let r = 0; r < tableNode.childCount; r++) {
      const row = tableNode.child(r);
      let cellOffset = offset + 1;
      for (let c = 0; c < row.childCount; c++) {
        const cell = row.child(c);
        const span = Number(cell.attrs.colspan) || 1;
        tr = tr.setNodeMarkup(cellOffset, undefined, { ...cell.attrs, colwidth: Array.from({ length: span }, () => equalWidth) });
        cellOffset += cell.nodeSize;
      }
      offset += row.nodeSize;
    }
    editor.view.dispatch(tr);
    toast.success('Distributed columns evenly.');
  };

  const sortActiveColumn = (direction: 'asc' | 'desc') => {
    if (!editor) return;
    const found = getCurrentTable();
    if (!found || found.tableNode.childCount < 2) return;
    const { tablePos, tableNode, colIndex } = found;
    const rows = [];
    for (let i = 0; i < tableNode.childCount; i++) rows.push(tableNode.child(i));
    const firstIsHeader = rows[0]?.firstChild?.type.name === 'tableHeader';
    const headerRows = firstIsHeader ? [rows[0]] : [];
    const dataRows = firstIsHeader ? rows.slice(1) : rows;
    if (dataRows.length < 2) return;
    const sorted = dataRows.slice().sort((a, b) => {
      const tA = (a.child(Math.min(colIndex, a.childCount - 1)).textContent ?? '').trim();
      const tB = (b.child(Math.min(colIndex, b.childCount - 1)).textContent ?? '').trim();
      const nA = Number(tA);
      const nB = Number(tB);
      const cmp = !Number.isNaN(nA) && !Number.isNaN(nB) && tA !== '' && tB !== '' ? nA - nB : tA.localeCompare(tB);
      return direction === 'asc' ? cmp : -cmp;
    });
    editor.view.dispatch(
      editor.state.tr.replaceWith(
        tablePos,
        tablePos + tableNode.nodeSize,
        tableNode.type.create(tableNode.attrs, [...headerRows, ...sorted]),
      ),
    );
    toast.success(`Sorted ${direction === 'asc' ? 'A–Z' : 'Z–A'}.`);
  };

  const moveRow = (delta: -1 | 1) => {
    if (!editor) return;
    const found = getCurrentTable();
    if (!found || found.rowIndex < 0) return;
    const { tablePos, tableNode, rowIndex } = found;
    const target = rowIndex + delta;
    if (target < 0 || target >= tableNode.childCount) return;
    const rows = [];
    for (let i = 0; i < tableNode.childCount; i++) rows.push(tableNode.child(i));
    const tmp = rows[rowIndex];
    rows[rowIndex] = rows[target];
    rows[target] = tmp;
    editor.view.dispatch(
      editor.state.tr.replaceWith(tablePos, tablePos + tableNode.nodeSize, tableNode.type.create(tableNode.attrs, rows)),
    );
  };

  const currentRowHeight = (() => {
    const found = getCurrentTable();
    if (!found || found.rowIndex < 0) return 38;
    return Number(found.tableNode.child(found.rowIndex).attrs.rowHeight) || 38;
  })();

  const handleInsertTable = (r: number, c: number) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertTable({ rows: Math.max(1, Math.min(20, r)), cols: Math.max(1, Math.min(12, c)), withHeaderRow: withHeader })
      .run();
  };

  if (!inTable) {
    return (
      <div className="space-y-5 p-5">
        <section className="space-y-2.5">
          <SectionLabel>Quick Insert</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            {[
              [2, 2],
              [3, 3],
              [4, 4],
              [5, 3],
            ].map(([r, c]) => (
              <button
                key={`${r}x${c}`}
                type="button"
                onClick={() => handleInsertTable(r, c)}
                className="flex h-11 items-center justify-center rounded-[11px] bg-[var(--control-bg)] text-[15px] font-medium hover:bg-[var(--control-hover)]"
              >
                {r} × {c}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3 border-t border-[var(--ws-border)] pt-5">
          <SectionLabel>Custom Size</SectionLabel>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[13px] text-[var(--ws-text-muted)]">Rows</span>
              <input
                type="number"
                min={1}
                max={20}
                value={insertRows}
                onChange={(e) => setInsertRows(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className={fieldClass}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[13px] text-[var(--ws-text-muted)]">Columns</span>
              <input
                type="number"
                min={1}
                max={12}
                value={insertCols}
                onChange={(e) => setInsertCols(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                className={fieldClass}
              />
            </label>
          </div>
          <SwitchRow label="Header row" checked={withHeader} onChange={setWithHeader} />
          <button
            type="button"
            onClick={() => handleInsertTable(insertRows, insertCols)}
            className="h-10 w-full rounded-[11px] bg-[#7272AB] text-[15px] font-medium text-[#FCFCFC] hover:opacity-90"
          >
            Insert {insertRows} × {insertCols} Table
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-5">
      <section className="space-y-2.5">
        <SectionLabel>Rows</SectionLabel>
        <div className="flex gap-1.5">
          <ToggleTile label="Add row above" onClick={() => editor?.chain().focus().addRowBefore().run()}>
            <ArrowUpToLineIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Add row below" onClick={() => editor?.chain().focus().addRowAfter().run()}>
            <ArrowDownToLineIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Move row up" onClick={() => moveRow(-1)}>
            <ArrowUpIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Move row down" onClick={() => moveRow(1)}>
            <ArrowDownIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Delete row" onClick={() => editor?.chain().focus().deleteRow().run()}>
            <Rows2Icon className="size-[18px] text-[#7899D4]" />
          </ToggleTile>
        </div>
        <label className="flex items-center justify-between gap-2 text-[13.5px] text-[var(--ws-text-muted)]">
          <span>Row height (px)</span>
          <input
            type="number"
            min={28}
            max={600}
            value={currentRowHeight}
            onChange={(e) => setCurrentRowHeight(Number(e.target.value) || 38)}
            className="h-9 w-24 rounded-[9px] bg-[var(--control-bg)] px-2.5 text-center text-[14px] text-[var(--ws-text)] focus:outline-none focus:ring-2 focus:ring-[#7272AB]/30"
          />
        </label>
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Columns &amp; Cells</SectionLabel>
        <div className="flex gap-1.5">
          <ToggleTile label="Add column left" onClick={() => editor?.chain().focus().addColumnBefore().run()}>
            <ArrowLeftToLineIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Add column right" onClick={() => editor?.chain().focus().addColumnAfter().run()}>
            <ArrowRightToLineIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Merge cells" disabled={!editor?.can().mergeCells()} onClick={() => editor?.chain().focus().mergeCells().run()}>
            <MergeIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Split cell" disabled={!editor?.can().splitCell()} onClick={() => editor?.chain().focus().splitCell().run()}>
            <SplitIcon className="size-[18px]" />
          </ToggleTile>
          <ToggleTile label="Delete column" onClick={() => editor?.chain().focus().deleteColumn().run()}>
            <Trash2Icon className="size-[18px] text-[#7899D4]" />
          </ToggleTile>
        </div>
        <button type="button" onClick={distributeColumns} className={rowBtnClass}>
          Distribute Columns Evenly
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => editor?.chain().focus().toggleHeaderRow().run()} className={rowBtnClass}>
            Header Row
          </button>
          <button type="button" onClick={() => editor?.chain().focus().toggleHeaderColumn().run()} className={rowBtnClass}>
            Header Col
          </button>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => sortActiveColumn('asc')}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--control-bg)] text-[14px] font-medium hover:bg-[var(--control-hover)]"
          >
            <ArrowUpDownIcon className="size-3.5" /> Sort A–Z
          </button>
          <button
            type="button"
            onClick={() => sortActiveColumn('desc')}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--control-bg)] text-[14px] font-medium hover:bg-[var(--control-hover)]"
          >
            <ArrowUpDownIcon className="size-3.5" /> Sort Z–A
          </button>
        </div>
      </section>

      <section className="space-y-3 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Table Layout &amp; Style</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          <ThemedSelect
            ariaLabel="Table theme"
            value={tableTheme}
            onValueChange={(v) =>
              editor
                ?.chain()
                .focus()
                .updateAttributes('table', { tableTheme: v as TableTheme })
                .run()
            }
            options={[
              { value: 'default', label: 'Default' },
              { value: 'striped', label: 'Striped' },
              { value: 'minimal', label: 'Minimal' },
              { value: 'accent', label: 'Accent' },
              { value: 'gridless', label: 'Gridless' },
            ]}
          />
          <ThemedSelect
            ariaLabel="Table width"
            value={tableWidth}
            onValueChange={(v) => editor?.chain().focus().updateAttributes('table', { tableWidth: v }).run()}
            options={[
              { value: '50%', label: '50% width' },
              { value: '75%', label: '75% width' },
              { value: '100%', label: '100% width' },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <ThemedSelect
            ariaLabel="Vertical alignment"
            value={vAlign}
            onValueChange={(v) => applyCellAttrsToScope({ verticalAlign: v }, 'cell')}
            options={[
              { value: 'top', label: 'Top' },
              { value: 'middle', label: 'Middle' },
              { value: 'bottom', label: 'Bottom' },
            ]}
          />
          <ThemedSelect
            ariaLabel="Cell padding"
            value={padding}
            onValueChange={(v) => applyCellAttrsToScope({ cellPadding: v }, 'table')}
            options={[
              { value: '3px 6px', label: 'Compact' },
              { value: '6px 8px', label: 'Normal' },
              { value: '10px 14px', label: 'Spacious' },
              { value: '14px 18px', label: 'Extra' },
            ]}
          />
        </div>
        <div className="flex gap-1.5">
          <ToggleTile label="Align cell left" onClick={() => editor?.chain().focus().setTextAlign('left').run()}>
            <AlignLeftIcon className="size-4" />
          </ToggleTile>
          <ToggleTile label="Align cell center" onClick={() => editor?.chain().focus().setTextAlign('center').run()}>
            <AlignCenterIcon className="size-4" />
          </ToggleTile>
          <ToggleTile label="Align cell right" onClick={() => editor?.chain().focus().setTextAlign('right').run()}>
            <AlignRightIcon className="size-4" />
          </ToggleTile>
        </div>
        <ColorSwatchPicker
          label="Cell fill"
          value={cellBg}
          mode="highlight"
          onChange={(hex) => applyCellAttrsToScope({ backgroundColor: hex || null }, 'cell')}
          onReset={() => applyCellAttrsToScope({ backgroundColor: null }, 'cell')}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => applyCellAttrsToScope({ backgroundColor: cellBg || '#E4E4F5' }, 'row')}
            className="h-9 rounded-[9px] bg-[var(--control-bg)] text-[13px] font-medium hover:bg-[var(--control-hover)]"
          >
            Fill Row
          </button>
          <button
            type="button"
            onClick={() => applyCellAttrsToScope({ backgroundColor: cellBg || '#F4F5FA' }, 'table')}
            className="h-9 rounded-[9px] bg-[var(--control-bg)] text-[13px] font-medium hover:bg-[var(--control-hover)]"
          >
            Fill Table
          </button>
        </div>
      </section>

      <section className="space-y-3 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Borders (Whole Table)</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          <ThemedSelect
            ariaLabel="Border width"
            value={borderWidth}
            onValueChange={(v) => applyCellAttrsToScope({ borderWidth: v }, 'table')}
            options={[
              { value: '0', label: 'No border' },
              { value: '1', label: '1 px' },
              { value: '2', label: '2 px' },
              { value: '3', label: '3 px' },
              { value: '4', label: '4 px' },
            ]}
          />
          <ThemedSelect
            ariaLabel="Border style"
            value={borderStyle}
            onValueChange={(v) => applyCellAttrsToScope({ borderStyle: v as TableBorderStyle }, 'table')}
            options={[
              { value: 'solid', label: 'Solid' },
              { value: 'dashed', label: 'Dashed' },
              { value: 'dotted', label: 'Dotted' },
              { value: 'double', label: 'Double' },
              { value: 'none', label: 'None' },
            ]}
          />
        </div>
        <ColorSwatchPicker
          label="Border color"
          value={borderColor}
          mode="text"
          onChange={(hex) => applyCellAttrsToScope({ borderColor: hex }, 'table')}
          onReset={() => applyCellAttrsToScope({ borderColor: null }, 'table')}
        />
      </section>

      <div className="border-t border-[var(--ws-border)] pt-4">
        <button
          type="button"
          onClick={() => editor?.chain().focus().deleteTable().run()}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[11px] bg-[var(--accent-secondary-soft)] text-[15px] font-medium text-[#7899D4] hover:bg-[#7899D4] hover:text-[#000000]"
        >
          <Trash2Icon className="size-[18px]" /> Delete Table
        </button>
      </div>
    </div>
  );
};

const ImagePanel = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);
  const { setIsImageOptionsOpen } = useDocument();
  const inputRef = useRef<HTMLInputElement>(null);

  const isSelected = Boolean(editor && (editor.isActive('imageResize') || editor.isActive('image')));
  const nodeName = editor?.isActive('imageResize') ? 'imageResize' : 'image';
  const attrs = isSelected && editor ? editor.getAttributes(nodeName) : {};
  const rotation = Number(attrs.rotation) || 0;

  const handlePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    e.target.value = '';
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      toast.error('Image must be smaller than 5 MB.');
      return;
    }
    const tid = toast.loading('Uploading image…');
    try {
      const url = await uploadImageToStorage(file);
      const targetNode = editor.state.schema.nodes.imageResize ? 'imageResize' : 'image';
      editor
        .chain()
        .focus()
        .insertContent({ type: targetNode, attrs: { src: url, alt: file.name } })
        .run();
      toast.success('Image inserted.', { id: tid });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed.', { id: tid });
    }
  };

  return (
    <div className="space-y-5 p-5">
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handlePicked} className="hidden" />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-[11px] bg-[#7272AB] text-[15px] font-medium text-[#FCFCFC] hover:opacity-90"
      >
        <UploadIcon className="size-[18px]" /> Upload Image
      </button>

      {isSelected && (
        <section className="space-y-3 border-t border-[var(--ws-border)] pt-5">
          <SectionLabel>Selected Image</SectionLabel>
          <ThemedSelect
            ariaLabel="Text wrapping"
            value={String(attrs.wrap || 'inline')}
            onValueChange={(v) => editor?.chain().focus().updateAttributes(nodeName, { wrap: v }).run()}
            options={[
              { value: 'inline', label: 'Inline' },
              { value: 'left', label: 'Float left' },
              { value: 'right', label: 'Float right' },
              { value: 'center', label: 'Center' },
            ]}
          />
          <button
            type="button"
            onClick={() =>
              editor
                ?.chain()
                .focus()
                .updateAttributes(nodeName, { rotation: (rotation + 90) % 360 })
                .run()
            }
            className={rowBtnClass}
          >
            <RotateCwIcon className="size-[18px]" /> Rotate 90°
          </button>
          <button type="button" onClick={() => setIsImageOptionsOpen(true)} className={rowBtnClass}>
            Alt text &amp; Sizing…
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().deleteSelection().run()}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-[11px] bg-[var(--accent-secondary-soft)] text-[15px] font-medium text-[#7899D4] hover:bg-[#7899D4] hover:text-[#000000]"
          >
            <Trash2Icon className="size-[18px]" /> Delete Image
          </button>
        </section>
      )}
    </div>
  );
};

const CodePanel = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);
  const inCode = Boolean(editor?.isActive('codeBlock'));
  const lang = inCode && editor ? String(editor.getAttributes('codeBlock').language || 'text') : 'typescript';

  return (
    <div className="space-y-4 p-5">
      {!inCode ? (
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-[11px] bg-[#7272AB] text-[15px] font-medium text-[#FCFCFC] hover:opacity-90"
        >
          <Code2Icon className="size-[18px]" /> Insert Code Block
        </button>
      ) : (
        <>
          <SectionLabel>Language</SectionLabel>
          <ThemedSelect
            ariaLabel="Code language"
            value={lang}
            onValueChange={(v) => editor?.chain().focus().updateAttributes('codeBlock', { language: v }).run()}
            options={CODE_LANGUAGES.map((l) => ({ value: l.value, label: l.label }))}
          />
          <button
            type="button"
            onClick={() => {
              if (!editor) return;
              void navigator.clipboard.writeText(editor.state.selection.$from.parent.textContent);
              toast.success('Copied code.');
            }}
            className={rowBtnClass}
          >
            <CopyIcon className="size-[18px]" /> Copy Code
          </button>
          <button type="button" onClick={() => editor?.chain().focus().setParagraph().run()} className={rowBtnClass}>
            Convert to Normal Text
          </button>
        </>
      )}
    </div>
  );
};

const LayoutBlocksPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  return (
    <div className="space-y-2 p-5">
      <SectionLabel>Layout Blocks</SectionLabel>
      <button type="button" onClick={() => editor?.commands.insertCallout('info')} className={rowBtnClass}>
        <MessageSquareQuoteIcon className="size-[18px]" /> Info Callout
      </button>
      <button type="button" onClick={() => editor?.commands.insertCallout('tip')} className={rowBtnClass}>
        <MessageSquareQuoteIcon className="size-[18px]" /> Tip Callout
      </button>
      <button type="button" onClick={() => editor?.commands.insertColumns(2)} className={rowBtnClass}>
        <Columns2Icon className="size-[18px]" /> 2 Columns
      </button>
      <button type="button" onClick={() => editor?.commands.insertColumns(3)} className={rowBtnClass}>
        <Columns2Icon className="size-[18px]" /> 3 Columns
      </button>
      <button type="button" onClick={() => editor?.commands.insertToggleSection('Section')} className={rowBtnClass}>
        <ChevronsUpDownIcon className="size-[18px]" /> Toggle Section
      </button>
      <button type="button" onClick={() => editor?.commands.insertToggleHeading(2, 'Heading')} className={rowBtnClass}>
        <HeadingIcon className="size-[18px]" /> Toggle Heading
      </button>
      <button type="button" onClick={() => editor?.commands.insertTextBox('inline')} className={rowBtnClass}>
        <SquareIcon className="size-[18px]" /> Text Box
      </button>
    </div>
  );
};

const ReferencesPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const { pageSettings, updatePageSettings, setIsReferencesOpen } = useDocument();

  const insertFootnote = () => {
    if (!editor) return;
    const noteId = `fn-${Date.now()}`;
    editor.chain().focus().insertFootnoteRef(noteId).run();
    updatePageSettings({ footnotes: [...pageSettings.footnotes, { id: noteId, text: '' }] });
    setTimeout(() => document.getElementById(`note-${noteId}`)?.focus(), 80);
  };

  return (
    <div className="space-y-2 p-5">
      <SectionLabel>References</SectionLabel>
      <button type="button" onClick={() => editor?.commands.insertTableOfContents()} className={rowBtnClass}>
        <ListTreeIcon className="size-[18px]" /> Table of Contents
      </button>
      <button type="button" onClick={insertFootnote} className={rowBtnClass}>
        <BookmarkPlusIcon className="size-[18px]" /> Footnote / Endnote
      </button>
      <button type="button" onClick={() => setIsReferencesOpen(true)} className={rowBtnClass}>
        <FileTextIcon className="size-[18px]" /> Citations &amp; Bookmarks…
      </button>
    </div>
  );
};

const VisualsPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const { setIsDrawingOpen } = useDocument();

  return (
    <div className="space-y-2 p-5">
      <SectionLabel>Visuals &amp; Math</SectionLabel>
      <button type="button" onClick={() => editor?.commands.insertChart('bar')} className={rowBtnClass}>
        <BarChart3Icon className="size-[18px]" /> Bar Chart
      </button>
      <button type="button" onClick={() => editor?.commands.insertMathBlock()} className={rowBtnClass}>
        <SigmaIcon className="size-[18px]" /> Math Equation
      </button>
      <button type="button" onClick={() => setIsDrawingOpen(true)} className={rowBtnClass}>
        <SparklesIcon className="size-[18px]" /> Drawing Canvas…
      </button>
      <button
        type="button"
        onClick={() => {
          const url = window.prompt('Paste an https:// URL:');
          if (url) editor?.commands.insertEmbed(url);
        }}
        className={rowBtnClass}
      >
        <GlobeIcon className="size-[18px]" /> Web Embed
      </button>
    </div>
  );
};

const BreaksPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const { setIsSnippetsOpen, setIsSymbolsOpen } = useDocument();
  return (
    <div className="space-y-2 p-5">
      <SectionLabel>Breaks &amp; Extras</SectionLabel>
      <button type="button" onClick={() => editor?.commands.insertPageBreak()} className={rowBtnClass}>
        <SeparatorHorizontalIcon className="size-[18px]" /> Page Break
      </button>
      <button
        type="button"
        onClick={() => editor?.commands.insertSectionBreak({ orientation: 'landscape', columns: 1 })}
        className={rowBtnClass}
      >
        <SeparatorHorizontalIcon className="size-[18px]" /> Section Break
      </button>
      <button type="button" onClick={() => setIsSnippetsOpen(true)} className={rowBtnClass}>
        <FileTextIcon className="size-[18px]" /> Reusable Snippet…
      </button>
      <button type="button" onClick={() => setIsSymbolsOpen(true)} className={rowBtnClass}>
        <SparklesIcon className="size-[18px]" /> Special Characters…
      </button>
    </div>
  );
};

const CoversPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  return (
    <div className="space-y-2 p-5">
      <SectionLabel>Cover Pages</SectionLabel>
      {COVER_PAGES.map((c) => (
        <button key={c.id} type="button" onClick={() => editor?.chain().focus().insertContentAt(0, c.html).run()} className={rowBtnClass}>
          {c.label}
        </button>
      ))}
    </div>
  );
};

const DisplayPanel = () => {
  const {
    showRuler,
    setShowRuler,
    showFormattingMarks,
    setShowFormattingMarks,
    mobilePrintLayout,
    setMobilePrintLayout,
    pageSettings,
    updatePageSettings,
    setFocusMode,
  } = useDocument();
  return (
    <div className="space-y-3 p-5">
      <SectionLabel>Display</SectionLabel>
      <div className="md:hidden">
        <SwitchRow label="Print layout (full page width)" checked={mobilePrintLayout} onChange={setMobilePrintLayout} />
      </div>
      <SwitchRow label="Rulers" checked={showRuler} onChange={setShowRuler} />
      <SwitchRow label="Formatting marks (¶)" checked={showFormattingMarks} onChange={setShowFormattingMarks} />
      <SwitchRow
        label="Dark page canvas"
        checked={pageSettings.darkPageCanvas}
        onChange={(v) => updatePageSettings({ darkPageCanvas: v })}
      />
      <div className="pt-2">
        <button type="button" onClick={() => setFocusMode(true)} className={rowBtnClass}>
          Enter Focus Mode
        </button>
      </div>
    </div>
  );
};

const ZoomPanel = () => {
  const { zoom, setZoom } = useDocument();
  return (
    <div className="space-y-5 p-5">
      <SectionLabel>Zoom Level</SectionLabel>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={50}
          max={200}
          step={5}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="h-2 flex-1 cursor-pointer accent-[#7272AB]"
        />
        <span className="w-14 text-right font-mono text-[16px] font-semibold text-[var(--ws-text)]">{zoom}%</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[50, 75, 100, 125, 150, 200].map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setZoom(lvl)}
            className={cn(
              'h-10 rounded-[10px] text-[15px] font-medium transition-colors',
              zoom === lvl ? 'bg-[#7272AB] text-[#FCFCFC]' : 'bg-[var(--control-bg)] text-[var(--ws-text)] hover:bg-[var(--control-hover)]',
            )}
          >
            {lvl}%
          </button>
        ))}
      </div>
    </div>
  );
};

const OutlinePanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);

  const headings = useMemo(() => {
    void version;
    if (!editor) return [] as Array<{ level: number; text: string; pos: number }>;
    const items: Array<{ level: number; text: string; pos: number }> = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading' && node.textContent.trim()) {
        items.push({ level: (node.attrs.level as number) || 1, text: node.textContent.trim(), pos });
      }
    });
    return items;
  }, [editor, version]);

  const jumpTo = (pos: number) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setTextSelection(pos + 1)
      .run();
    const dom = editor.view.nodeDOM(pos);
    if (dom instanceof HTMLElement) dom.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (headings.length === 0) {
    return <p className="p-5 text-[15px] text-[var(--ws-text-muted)]">No headings yet.</p>;
  }

  return (
    <ul className="space-y-1 p-4">
      {headings.map((h, i) => (
        <li key={`${h.pos}-${i}`}>
          <button
            type="button"
            onClick={() => jumpTo(h.pos)}
            style={{ paddingLeft: `${(h.level - 1) * 14 + 12}px` }}
            className={cn(
              'w-full truncate rounded-[10px] py-2 pr-3 text-left text-[15px] text-[var(--ws-text-secondary)] hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]',
              h.level === 1 && 'font-semibold text-[var(--ws-text)]',
              h.level === 2 && 'font-medium',
            )}
          >
            {h.text}
          </button>
        </li>
      ))}
    </ul>
  );
};

const PageSetupPanel = () => {
  const { pageSettings, updatePageSettings, leftMargin, rightMargin, setLeftMargin, setRightMargin } = useDocument();

  return (
    <div className="space-y-5 p-5">
      <section className="space-y-3">
        <SectionLabel>Page</SectionLabel>
        <ThemedSelect
          ariaLabel="Paper size"
          value={pageSettings.paperSize}
          onValueChange={(v) => updatePageSettings({ paperSize: v as PaperSize })}
          options={Object.entries(PAPER_DIMENSIONS).map(([key, cfg]) => ({ value: key, label: cfg.label }))}
        />
        <div className="grid grid-cols-2 gap-2">
          <ThemedSelect
            ariaLabel="Orientation"
            value={pageSettings.orientation}
            onValueChange={(v) => updatePageSettings({ orientation: v as 'portrait' | 'landscape' })}
            options={[
              { value: 'portrait', label: 'Portrait' },
              { value: 'landscape', label: 'Landscape' },
            ]}
          />
          <ThemedSelect
            ariaLabel="Columns"
            value={String(pageSettings.columns)}
            onValueChange={(v) => updatePageSettings({ columns: Number(v) as 1 | 2 | 3 })}
            options={[
              { value: '1', label: '1 column' },
              { value: '2', label: '2 columns' },
              { value: '3', label: '3 columns' },
            ]}
          />
        </div>
        <ThemedSelect
          ariaLabel="Document status"
          value={pageSettings.docStatus}
          onValueChange={(v) => updatePageSettings({ docStatus: v as DocStatus })}
          options={[
            { value: '', label: 'No status' },
            { value: 'draft', label: 'Draft' },
            { value: 'review', label: 'In Review' },
            { value: 'final', label: 'Final' },
          ]}
        />
      </section>

      <section className="space-y-2.5 border-t border-[var(--ws-border)] pt-5">
        <SectionLabel>Margins (px)</SectionLabel>
        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1">
            <span className="text-[13.5px] text-[var(--ws-text-muted)]">Left</span>
            <input
              type="number"
              min={0}
              max={250}
              value={Math.round(leftMargin)}
              onChange={(e) => setLeftMargin(Math.max(0, Math.min(250, Number(e.target.value) || 0)))}
              className={fieldClass}
            />
          </label>
          <label className="space-y-1">
            <span className="text-[13.5px] text-[var(--ws-text-muted)]">Right</span>
            <input
              type="number"
              min={0}
              max={250}
              value={Math.round(rightMargin)}
              onChange={(e) => setRightMargin(Math.max(0, Math.min(250, Number(e.target.value) || 0)))}
              className={fieldClass}
            />
          </label>
          <label className="space-y-1">
            <span className="text-[13.5px] text-[var(--ws-text-muted)]">Top</span>
            <input
              type="number"
              min={16}
              max={160}
              value={pageSettings.topMargin}
              onChange={(e) => updatePageSettings({ topMargin: Math.max(16, Math.min(160, Number(e.target.value) || 40)) })}
              className={fieldClass}
            />
          </label>
          <label className="space-y-1">
            <span className="text-[13.5px] text-[var(--ws-text-muted)]">Bottom</span>
            <input
              type="number"
              min={16}
              max={160}
              value={pageSettings.bottomMargin}
              onChange={(e) => updatePageSettings({ bottomMargin: Math.max(16, Math.min(160, Number(e.target.value) || 40)) })}
              className={fieldClass}
            />
          </label>
        </div>
      </section>
    </div>
  );
};

const StatsPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { totalPages } = useDocument();

  const stats = useMemo(() => {
    void version;
    if (!editor || editor.isDestroyed || !editor.schema) return computeDocumentStats('', '', '');
    const { from, to } = editor.state.selection;
    const sel = from !== to ? editor.state.doc.textBetween(from, to, ' ') : '';
    return computeDocumentStats(editor.getText(), editor.getHTML(), sel);
  }, [editor, version]);

  const rows = [
    ['Words', stats.words],
    ['Characters', stats.characters],
    ['Pages', totalPages],
    ['Reading time', `${stats.readingMinutes} min`],
  ];

  return (
    <div className="grid grid-cols-2 gap-3 p-5">
      {rows.map(([label, val]) => (
        <div key={String(label)} className="rounded-[12px] bg-[var(--control-bg)] p-3.5">
          <span className="block text-[13px] text-[var(--ws-text-muted)]">{label}</span>
          <span className="mt-1 block text-[22px] font-semibold tracking-tight text-[var(--ws-text)]">{val}</span>
        </div>
      ))}
    </div>
  );
};

const SaveRevisionPanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const { document: doc, leftMargin, rightMargin, refreshVersions, setActiveContextPanel } = useDocument();
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (typeof window !== 'undefined' && !window.navigator.onLine) {
      toast.info('Offline — edits are saved locally.');
      return;
    }
    setSaving(true);
    try {
      await saveVersion(doc.id, {
        title: doc.title,
        content: editor ? editor.getHTML() : doc.content,
        leftMargin,
        rightMargin,
        message: note.trim() || 'Saved revision',
        force: true,
      });
      await refreshVersions();
      setNote('');
      toast.success('Revision saved.');
      setActiveContextPanel('versions');
    } catch {
      toast.error('Failed to save revision.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 p-5">
      <SectionLabel>Revision Note</SectionLabel>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && void save()}
        placeholder="What changed?"
        className={fieldClass}
      />
      <button
        type="button"
        disabled={saving}
        onClick={() => void save()}
        className="h-11 w-full rounded-[11px] bg-[#7272AB] text-[15px] font-medium text-[#FCFCFC] hover:opacity-90 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save Revision'}
      </button>
    </div>
  );
};

const VersionsPanel = () => {
  const router = useRouter();
  const { document: doc, versions, applyRestoredState } = useDocument();
  const [busyId, setBusyId] = useState<string | null>(null);

  const togglePin = async (id: string, isPinned: boolean) => {
    setBusyId(id);
    try {
      const res = await updateVersionMeta(doc.id, id, { isPinned: !isPinned });
      applyRestoredState(doc, res.versions);
    } catch {
      toast.error('Could not update pin.');
    } finally {
      setBusyId(null);
    }
  };

  const labelVersion = async (id: string, current?: string | null) => {
    const next = window.prompt('Name this version:', current ?? '');
    if (next === null) return;
    setBusyId(id);
    try {
      const res = await updateVersionMeta(doc.id, id, { label: next });
      applyRestoredState(doc, res.versions);
    } catch {
      toast.error('Could not update label.');
    } finally {
      setBusyId(null);
    }
  };

  const restore = async (id: string, num: number) => {
    setBusyId(id);
    try {
      const res = await restoreVersion(doc.id, id);
      applyRestoredState(res.document, res.versions);
      toast.success(`Restored version ${num}.`);
    } catch {
      toast.error('Could not restore version.');
    } finally {
      setBusyId(null);
    }
  };

  const duplicate = async (id: string, num: number) => {
    setBusyId(id);
    try {
      const snap = await getVersionFull(doc.id, id);
      const copy = await createDocument({
        title: `${snap.title} (v${num} copy)`,
        initialContent: snap.content,
        kind: doc.kind,
        language: doc.language,
      });
      toast.success(`Created copy from v${num}.`);
      router.push(getDocumentPath(copy));
    } catch {
      toast.error('Could not duplicate version.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3 p-4">
      {versions.length === 0 ? (
        <p className="py-8 text-center text-[15px] text-[var(--ws-text-muted)]">No saved versions yet.</p>
      ) : (
        versions.map((v, idx) => (
          <div key={v.id} className="rounded-[12px] bg-[var(--control-bg)] p-3.5 text-[14px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--ws-text)]">v{v.versionNumber}</span>
              <span className="text-[12.5px] text-[var(--ws-text-muted)]" title={format(new Date(v.createdAt), 'PPpp')}>
                {formatDistanceToNow(new Date(v.createdAt), { addSuffix: true })}
              </span>
            </div>
            {v.label && <p className="mt-1 text-[13px] font-medium text-[#7899D4]">{v.label}</p>}
            <p className="mt-1 line-clamp-2 text-[var(--ws-text-secondary)]">{v.message}</p>
            <div className="mt-2.5 flex items-center justify-between">
              <DiffStatBar additions={v.additions} deletions={v.deletions} />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Pin"
                  disabled={busyId === v.id}
                  onClick={() => void togglePin(v.id, v.isPinned)}
                  className={cn(
                    'rounded-[7px] p-1.5 hover:bg-[var(--control-hover)]',
                    v.isPinned ? 'text-[#7899D4]' : 'text-[var(--ws-text-muted)]',
                  )}
                >
                  <PinIcon className="size-4" />
                </button>
                <button
                  type="button"
                  title="Name version"
                  disabled={busyId === v.id}
                  onClick={() => void labelVersion(v.id, v.label)}
                  className="rounded-[7px] p-1.5 text-[var(--ws-text-muted)] hover:bg-[var(--control-hover)]"
                >
                  <TagIcon className="size-4" />
                </button>
                <button
                  type="button"
                  title="Duplicate from version"
                  disabled={busyId === v.id}
                  onClick={() => void duplicate(v.id, v.versionNumber)}
                  className="rounded-[7px] p-1.5 text-[var(--ws-text-muted)] hover:bg-[var(--control-hover)]"
                >
                  <GitBranchPlusIcon className="size-4" />
                </button>
                {idx > 0 && (
                  <button
                    type="button"
                    title={`Restore v${v.versionNumber}`}
                    disabled={busyId === v.id}
                    onClick={() => void restore(v.id, v.versionNumber)}
                    className="rounded-[7px] p-1.5 text-[var(--ws-text-secondary)] hover:bg-[#7272AB] hover:text-[#FCFCFC]"
                  >
                    <RotateCcwIcon className="size-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

const ComparePanel = () => {
  const { document: doc, versions } = useDocument();
  const [fromId, setFromId] = useState('empty');
  const [toId, setToId] = useState('current');
  const [mode, setMode] = useState<DiffMode>('text');
  const [diff, setDiff] = useState<VersionDiffResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (versions.length > 0 && fromId === 'empty' && toId === 'current') {
      setToId(versions[0].id);
      setFromId(versions[0].parentId ?? 'empty');
    }
  }, [versions, fromId, toId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const editor = useEditorStore.getState().editor;
    getVersionDiff(doc.id, {
      from: fromId,
      to: toId,
      mode,
      currentTitle: doc.title,
      currentContent: editor ? editor.getHTML() : doc.content,
    })
      .then((res) => !cancelled && setDiff(res))
      .catch(() => !cancelled && setDiff(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [doc.id, doc.title, doc.content, fromId, toId, mode]);

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="grid grid-cols-2 gap-2">
        <ThemedSelect
          ariaLabel="From version"
          value={fromId}
          onValueChange={setFromId}
          options={[{ value: 'empty', label: 'Empty' }, ...versions.map((v) => ({ value: v.id, label: `v${v.versionNumber}` }))]}
        />
        <ThemedSelect
          ariaLabel="To version"
          value={toId}
          onValueChange={setToId}
          options={[{ value: 'current', label: 'Current' }, ...versions.map((v) => ({ value: v.id, label: `v${v.versionNumber}` }))]}
        />
      </div>

      <div className="flex gap-1 rounded-[10px] bg-[var(--control-bg)] p-1 text-[14px]">
        {(['text', 'html'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'flex-1 rounded-[8px] py-1.5 font-medium',
              mode === m ? 'bg-[#7272AB] text-[#FCFCFC]' : 'text-[var(--ws-text-secondary)]',
            )}
          >
            {m === 'text' ? 'Text' : 'Markup'}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-auto rounded-[12px] bg-[#FCFCFC]">
        {loading ? (
          <div className="flex h-24 items-center justify-center">
            <Loader2Icon className="size-5 animate-spin text-[#2F2F2F]" />
          </div>
        ) : diff ? (
          <DiffViewer lines={diff.lines} additions={diff.additions} deletions={diff.deletions} className="min-h-full border-none" />
        ) : (
          <p className="p-4 text-center text-[14px] text-[#2F2F2F]/60">No comparison available.</p>
        )}
      </div>
    </div>
  );
};

const StructurePanel = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const [view, setView] = useState<'overview' | 'markdown' | 'json'>('overview');
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => {
    void version;
    if (!editor || editor.isDestroyed || !editor.schema) {
      return { blocks: 0, headings: 0, tables: 0, images: 0, codeBlocks: 0, json: '', markdown: '' };
    }
    let blocks = 0;
    let headings = 0;
    let tables = 0;
    let images = 0;
    let codeBlocks = 0;
    editor.state.doc.descendants((n) => {
      if (n.isBlock) blocks++;
      if (n.type.name === 'heading') headings++;
      if (n.type.name === 'table') tables++;
      if (n.type.name === 'image' || n.type.name === 'imageResize') images++;
      if (n.type.name === 'codeBlock') codeBlocks++;
    });
    return {
      blocks,
      headings,
      tables,
      images,
      codeBlocks,
      json: view === 'json' ? JSON.stringify(editor.getJSON(), null, 2) : '',
      markdown: view === 'markdown' ? htmlToMarkdown(editor.getHTML()) : '',
    };
  }, [editor, version, view]);

  const copy = async () => {
    const content = view === 'json' ? summary.json : summary.markdown;
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex gap-1 rounded-[10px] bg-[var(--control-bg)] p-1 text-[14px]">
        {(['overview', 'markdown', 'json'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setView(t)}
            className={cn(
              'flex-1 rounded-[8px] py-1.5 font-medium capitalize',
              view === t ? 'bg-[#7272AB] text-[#FCFCFC]' : 'text-[var(--ws-text-secondary)]',
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {view === 'overview' ? (
        <div className="grid grid-cols-2 gap-2.5">
          {[
            ['Blocks', summary.blocks],
            ['Headings', summary.headings],
            ['Tables', summary.tables],
            ['Images', summary.images],
            ['Code', summary.codeBlocks],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-[12px] bg-[var(--control-bg)] p-3.5">
              <span className="block text-[13px] text-[var(--ws-text-muted)]">{label}</span>
              <span className="mt-1 block text-[20px] font-semibold text-[var(--ws-text)]">{val}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex items-center justify-between text-[13.5px] text-[var(--ws-text-muted)]">
            <span className="uppercase">{view}</span>
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]"
            >
              {copied ? <CheckIcon className="size-4 text-[#7272AB]" /> : <CopyIcon className="size-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="min-h-0 flex-1 overflow-auto rounded-[12px] bg-[var(--control-bg)] p-3 font-mono text-[13px] leading-relaxed text-[var(--ws-text)]">
            {view === 'json' ? summary.json : summary.markdown}
          </pre>
        </div>
      )}
    </div>
  );
};

const TemplatesPanel = () => {
  const router = useRouter();
  const [custom, setCustom] = useState<CustomTemplate[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    void listCustomTemplates()
      .then(setCustom)
      .catch(() => setCustom([]));
  }, []);

  const open = (title: string, initialContent: string) => {
    setCreating(true);
    createDocument({ title, initialContent })
      .then((doc) => router.push(getDocumentPath(doc)))
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Could not create document.'))
      .finally(() => setCreating(false));
  };

  return (
    <div className={cn('space-y-5 p-4', creating && 'pointer-events-none opacity-60')}>
      <div className="space-y-1">
        {templates.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => open(tpl.label, tpl.initialContent)}
            className="flex w-full items-center gap-3 rounded-[11px] p-2 text-left text-[15px] font-medium text-[var(--ws-text)] hover:bg-[var(--control-hover)]"
          >
            <div
              className="h-11 w-8 shrink-0 rounded-[5px] border border-[var(--ws-border)] bg-[#FCFCFC] bg-cover bg-center"
              style={{ backgroundImage: `url(${tpl.imageUrl})` }}
            />
            <span className="truncate">{tpl.label}</span>
          </button>
        ))}
      </div>

      {custom.length > 0 && (
        <div className="space-y-1 border-t border-[var(--ws-border)] pt-4">
          <SectionLabel>Saved</SectionLabel>
          {custom.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => open(tpl.title.replace(/ Template$/i, ''), tpl.content)}
              className={rowBtnClass}
            >
              <LayoutTemplateIcon className="size-[18px] shrink-0 text-[#7272AB]" />
              <span className="truncate">{tpl.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const ShortcutsPanel = () => {
  const shortcuts = [
    ['Bold', '⌘B'],
    ['Italic', '⌘I'],
    ['Underline', '⌘U'],
    ['Undo', '⌘Z'],
    ['Redo', '⌘⇧Z'],
    ['Find & Replace', '⌘F'],
    ['Quick Jump', '⌘K'],
    ['Print / PDF', '⌘P'],
    ['Shortcuts Modal', '⌘/'],
  ];
  return (
    <div className="space-y-1.5 p-5">
      {shortcuts.map(([label, keys]) => (
        <div key={label} className="flex h-10 items-center justify-between rounded-[10px] bg-[var(--control-bg)] px-3.5 text-[14.5px]">
          <span className="text-[var(--ws-text)]">{label}</span>
          <kbd className="font-mono text-[13px] text-[var(--ws-text-muted)]">{keys}</kbd>
        </div>
      ))}
    </div>
  );
};

const FormatsPanel = () => {
  const formats = ['Rich Text (.docx, .odt, .rtf)', 'Markdown (.md)', 'JSON (.json)', 'Source Code', 'HTML (.html)', 'Plain Text (.txt)'];
  return (
    <div className="space-y-2 p-5">
      <SectionLabel>Supported Files</SectionLabel>
      {formats.map((f) => (
        <div key={f} className="flex h-10 items-center rounded-[10px] bg-[var(--control-bg)] px-3.5 text-[14.5px] text-[var(--ws-text)]">
          {f}
        </div>
      ))}
    </div>
  );
};

export const RightPanelDock = () => {
  const { activeContextPanel, isContextPanelOpen, setIsContextPanelOpen, rightPanelWidth, setRightPanelWidth, pageSettings, zoom } =
    useDocument();
  const dragStartRef = useRef<{ x: number; w: number } | null>(null);
  const autoSizedRef = useRef(false);

  const getMaxAvailableWidth = () => {
    if (typeof window === 'undefined') return 420;
    const { width: pageWidth } = getPageDimensions(pageSettings);
    const scaledPage = pageWidth * (zoom / 100);
    // Remaining horizontal space beside the 248px left toolbar + document canvas + subtle breathing room.
    const freeSpace = window.innerWidth - 248 - scaledPage - 48;
    return Math.max(260, Math.min(540, Math.round(freeSpace)));
  };

  // On open (desktop), stretch cleanly to the maximum available free X-axis width beside the page.
  useEffect(() => {
    if (!isContextPanelOpen) {
      autoSizedRef.current = false;
      return;
    }
    if (typeof window === 'undefined' || window.innerWidth < 768) return;
    const maxW = getMaxAvailableWidth();
    if (!autoSizedRef.current) {
      autoSizedRef.current = true;
      setRightPanelWidth(maxW);
    } else if (rightPanelWidth > maxW) {
      setRightPanelWidth(maxW);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isContextPanelOpen, zoom, pageSettings.paperSize, pageSettings.orientation]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) return;
      const maxW = getMaxAvailableWidth();
      if (rightPanelWidth > maxW) setRightPanelWidth(maxW);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rightPanelWidth, zoom, pageSettings.paperSize, pageSettings.orientation]);

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    dragStartRef.current = { x: e.clientX, w: rightPanelWidth };

    const onMove = (ev: PointerEvent) => {
      if (!dragStartRef.current) return;
      const maxW = getMaxAvailableWidth();
      const target = dragStartRef.current.w + (dragStartRef.current.x - ev.clientX);
      setRightPanelWidth(Math.max(208, Math.min(maxW, target)));
    };
    const onUp = () => {
      dragStartRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (!isContextPanelOpen) return null;

  const isCompact = rightPanelWidth < 292;

  const panelBody = (
    <>
      {activeContextPanel === 'font' && <FontPanel />}
      {activeContextPanel === 'paragraph' && <ParagraphPanel />}
      {activeContextPanel === 'colors' && <ColorsPanel />}
      {activeContextPanel === 'styles' && <StylesPanel />}
      {activeContextPanel === 'link' && <LinkPanel />}
      {activeContextPanel === 'export' && <ExportPanel />}
      {activeContextPanel === 'templates' && <TemplatesPanel />}
      {activeContextPanel === 'rename' && <RenamePanel />}
      {activeContextPanel === 'trash' && <TrashPanel />}
      {activeContextPanel === 'find' && <FindPanel />}
      {activeContextPanel === 'case' && <CasePanel />}
      {activeContextPanel === 'lists' && <ListsPanel />}
      {activeContextPanel === 'table' && <TablePanel />}
      {activeContextPanel === 'image' && <ImagePanel />}
      {activeContextPanel === 'code' && <CodePanel />}
      {activeContextPanel === 'layout-blocks' && <LayoutBlocksPanel />}
      {activeContextPanel === 'references' && <ReferencesPanel />}
      {activeContextPanel === 'visuals' && <VisualsPanel />}
      {activeContextPanel === 'breaks' && <BreaksPanel />}
      {activeContextPanel === 'covers' && <CoversPanel />}
      {activeContextPanel === 'display' && <DisplayPanel />}
      {activeContextPanel === 'zoom' && <ZoomPanel />}
      {activeContextPanel === 'outline' && <OutlinePanel />}
      {activeContextPanel === 'structure' && <StructurePanel />}
      {(activeContextPanel === 'page-setup' || activeContextPanel === 'headers') && <PageSetupPanel />}
      {activeContextPanel === 'stats' && <StatsPanel />}
      {activeContextPanel === 'save-revision' && <SaveRevisionPanel />}
      {activeContextPanel === 'versions' && <VersionsPanel />}
      {activeContextPanel === 'compare' && <ComparePanel />}
      {activeContextPanel === 'shortcuts' && <ShortcutsPanel />}
      {activeContextPanel === 'formats' && <FormatsPanel />}
    </>
  );

  return (
    <>
      <div className="hidden shrink-0 md:flex print:hidden">
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize properties panel"
          onPointerDown={startResize}
          className="w-1 cursor-ew-resize transition-colors duration-150 hover:bg-[#7272AB]/50"
        />
        <aside
          aria-label={PANEL_TITLES[activeContextPanel]}
          style={{ width: rightPanelWidth }}
          data-compact={isCompact ? 'true' : 'false'}
          className={cn('glass-panel flex h-full flex-col border-l text-[var(--ws-text)]', isCompact && 'right-panel-compact')}
        >
          <header
            className={cn(
              'flex h-12 shrink-0 items-center justify-between border-b border-[var(--ws-border)]',
              isCompact ? 'px-3' : 'px-5',
            )}
          >
            <span className={cn('truncate font-semibold tracking-tight text-[var(--ws-text)]', isCompact ? 'text-[14px]' : 'text-[16px]')}>
              {PANEL_TITLES[activeContextPanel]}
            </span>
            <button
              type="button"
              aria-label="Hide panel"
              onClick={() => setIsContextPanelOpen(false)}
              className="shrink-0 rounded-[8px] p-1.5 text-[var(--ws-text-muted)] hover:bg-[var(--control-hover)] hover:text-[var(--ws-text)]"
            >
              <XIcon className="size-4" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">{panelBody}</div>
        </aside>
      </div>

      <div className="fixed inset-0 z-40 md:hidden print:hidden">
        <div className="fixed inset-0 bg-[#000000]/35" onClick={() => setIsContextPanelOpen(false)} />
        <aside
          aria-label={PANEL_TITLES[activeContextPanel]}
          className="glass-popover fixed inset-x-0 bottom-0 z-50 flex max-h-[76dvh] flex-col rounded-t-[22px] border-t pb-[env(safe-area-inset-bottom)] shadow-2xl"
        >
          <div className="flex shrink-0 justify-center pb-0.5 pt-2">
            <span aria-hidden="true" className="h-1 w-10 rounded-full bg-[var(--ws-border-strong)]" />
          </div>
          <header className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--ws-border)] px-4">
            <span className="truncate text-[15.5px] font-semibold text-[var(--ws-text)]">{PANEL_TITLES[activeContextPanel]}</span>
            <button
              type="button"
              aria-label="Hide panel"
              onClick={() => setIsContextPanelOpen(false)}
              className="rounded-[8px] p-1.5 text-[var(--ws-text-muted)] hover:bg-[var(--control-hover)]"
            >
              <XIcon className="size-4" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{panelBody}</div>
        </aside>
      </div>
    </>
  );
};
