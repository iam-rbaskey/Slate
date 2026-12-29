'use client';

import CodeBlock from '@tiptap/extension-code-block';
import FontFamily from '@tiptap/extension-font-family';
import Highlight from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import TextAlign from '@tiptap/extension-text-align';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { EditorContent, ReactNodeViewRenderer, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { CodeBlockView } from '@/components/code-block-view';
import { AutoCorrectExtension } from '@/extensions/autocorrect';
import { BookmarkMark } from '@/extensions/bookmark';
import { CalloutBlockExtension } from '@/extensions/callout-block';
import { ChartBlockExtension } from '@/extensions/chart-node';
import { ColumnGroupExtension, ColumnNode } from '@/extensions/column-layout';
import { EmbedBlockExtension } from '@/extensions/embed-block';
import { EnhancedImage } from '@/extensions/enhanced-image';
import { FindReplaceExtension } from '@/extensions/find-replace';
import { FontSizeExtension } from '@/extensions/font-size';
import { FootnoteRefExtension } from '@/extensions/footnote-ref';
import { LineHeightExtension } from '@/extensions/line-height';
import { MathBlockExtension, MathInlineExtension } from '@/extensions/math-node';
import { PageBreakExtension } from '@/extensions/page-break';
import { ParagraphFormattingExtension } from '@/extensions/paragraph-formatting';
import { SectionBreakExtension } from '@/extensions/section-break';
import { CustomTable, CustomTableCell, CustomTableHeader } from '@/extensions/table-cell-bg';
import { TableOfContentsExtension } from '@/extensions/table-of-contents';
import { CustomTableRow, TableRowResizeExtension } from '@/extensions/table-row-resize';
import { TextBoxExtension } from '@/extensions/text-box';
import { SubscriptExtension, SuperscriptExtension } from '@/extensions/text-scripts';
import { ToggleHeadingExtension } from '@/extensions/toggle-heading';
import { ToggleSectionExtension } from '@/extensions/toggle-section';
import { DeletionMark, InsertionMark, TrackChangesExtension } from '@/extensions/track-changes';
import { uploadImageToStorage } from '@/lib/image-compress';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/lib/plans';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import { getPageDimensions } from '@/types/page-settings';

import { BlockHandle } from './block-handle';
import { useDocument } from './document-context';
import { Ruler, VerticalRuler } from './ruler';

const CustomCodeBlock = CodeBlock.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView);
  },
}).configure({
  enableTabIndentation: true,
  tabSize: 2,
  defaultLanguage: 'text',
  HTMLAttributes: {
    spellcheck: 'false',
  },
});

interface EditorProps {
  initialContent?: string;
}

export const Editor = ({ initialContent = '' }: EditorProps) => {
  const setEditor = useEditorStore((state) => state.setEditor);
  const notifyChange = useEditorStore((state) => state.notifyChange);
  const {
    leftMargin,
    rightMargin,
    scheduleSave,
    pageSettings,
    updatePageSettings,
    zoom,
    totalPages,
    setTotalPages,
    showRuler,
    showFormattingMarks,
    mobilePrintLayout,
  } = useDocument();

  const rafRef = useRef<number | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [measuredHeight, setMeasuredHeight] = useState(1056);
  const { width: pageWidth, height: pageHeight } = getPageDimensions(pageSettings);

  const scheduleToolbarSync = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      notifyChange();
    });
  }, [notifyChange]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Measure real canvas height for accurate Page X of Y & visual page break dividers.
  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height ?? pageHeight;
      setMeasuredHeight(Math.max(pageHeight, h));
      setTotalPages(Math.max(1, Math.ceil(h / pageHeight)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageHeight, setTotalPages]);

  const borderStyleClass =
    pageSettings.pageBorder === 'thin'
      ? 'border border-[#2F2F2F]/60'
      : pageSettings.pageBorder === 'double'
        ? 'border-4 border-double border-[#2F2F2F]'
        : pageSettings.pageBorder === 'accent'
          ? 'border-2 border-[#7272AB]'
          : 'border border-[var(--ws-border)]';

  const editor = useEditor({
    content: initialContent,
    onCreate: ({ editor }) => {
      setEditor(editor);
      scheduleToolbarSync();
    },
    onUpdate: ({ editor }) => {
      scheduleToolbarSync();
      scheduleSave({ content: editor.getHTML() });
    },
    onSelectionUpdate: () => scheduleToolbarSync(),
    onTransaction: () => scheduleToolbarSync(),
    onFocus: () => scheduleToolbarSync(),
    onBlur: () => scheduleToolbarSync(),
    onContentError: () => scheduleToolbarSync(),
    onDestroy: () => setEditor(null),
    autofocus: true,
    editorProps: {
      handlePaste(view, event) {
        const items = Array.from(event.clipboardData?.items ?? []);
        const imageItem = items.find((item) => item.type.startsWith('image/'));
        if (!imageItem) return false;

        const file = imageItem.getAsFile();
        if (!file) return false;

        event.preventDefault();
        if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
          toast.error('Image must be smaller than 5 MB.');
          return true;
        }

        const toastId = toast.loading('Optimizing & uploading pasted image...');
        void uploadImageToStorage(file)
          .then((url) => {
            const nodeType = view.state.schema.nodes.imageResize || view.state.schema.nodes.image;
            if (!nodeType) return;
            const node = nodeType.create({ src: url, alt: file.name || 'Pasted image' });
            view.dispatch(view.state.tr.replaceSelectionWith(node));
            toast.success('Image uploaded.', { id: toastId });
          })
          .catch((error) => {
            toast.error(error instanceof Error ? error.message : 'Failed to upload image.', { id: toastId });
          });

        return true;
      },
      handleDrop(view, event, _slice, moved) {
        if (moved) return false;
        const file = Array.from(event.dataTransfer?.files ?? []).find((f) => f.type.startsWith('image/'));
        if (!file) return false;

        event.preventDefault();
        if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
          toast.error('Image must be smaller than 5 MB.');
          return true;
        }

        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        const toastId = toast.loading('Optimizing & uploading image...');
        void uploadImageToStorage(file)
          .then((url) => {
            const nodeType = view.state.schema.nodes.imageResize || view.state.schema.nodes.image;
            if (!nodeType) return;
            const node = nodeType.create({ src: url, alt: file.name || 'Dropped image' });
            const pos = coords?.pos ?? view.state.selection.from;
            view.dispatch(view.state.tr.insert(pos, node));
            toast.success('Image uploaded.', { id: toastId });
          })
          .catch((error) => {
            toast.error(error instanceof Error ? error.message : 'Failed to upload image.', { id: toastId });
          });

        return true;
      },
      attributes: {
        style: [
          `width: ${pageWidth}px`,
          `min-height: ${pageHeight}px`,
          `padding-left: ${leftMargin}px`,
          `padding-right: ${rightMargin}px`,
          `padding-top: ${pageSettings.headerText || pageSettings.firstPageHeader ? pageSettings.topMargin + 28 : pageSettings.topMargin}px`,
          `padding-bottom: ${pageSettings.footerText || pageSettings.showPageNumbers ? pageSettings.bottomMargin + 28 : pageSettings.bottomMargin}px`,
          `background-color: ${pageSettings.darkPageCanvas ? '#2F2F2F' : pageSettings.pageColor === '#ffffff' ? '#FCFCFC' : pageSettings.pageColor}`,
          pageSettings.columns > 1 ? `column-count: ${pageSettings.columns}; column-gap: 32px` : '',
          pageSettings.hangingIndent > 0 ? `text-indent: -${pageSettings.hangingIndent}px` : '',
        ]
          .filter(Boolean)
          .join('; '),
        class: cn(
          'focus:outline-none print:border-0 print:rounded-none print:shadow-none flex flex-col cursor-text rounded-[6px]',
          borderStyleClass,
          showFormattingMarks && 'show-formatting-marks',
          pageSettings.darkPageCanvas && 'dark-page-canvas',
        ),
      },
    },
    extensions: [
      AutoCorrectExtension,
      BookmarkMark,
      CalloutBlockExtension,
      ChartBlockExtension,
      Color,
      ColumnGroupExtension,
      ColumnNode,
      CustomCodeBlock,
      CustomTable.configure({ resizable: true }),
      CustomTableHeader,
      CustomTableCell,
      CustomTableRow,
      TableRowResizeExtension,
      DeletionMark,
      EmbedBlockExtension,
      EnhancedImage,
      FindReplaceExtension,
      FontFamily,
      FontSizeExtension,
      FootnoteRefExtension,
      Highlight.configure({ multicolor: true }),
      InsertionMark,
      LineHeightExtension,
      MathBlockExtension,
      MathInlineExtension,
      PageBreakExtension,
      ParagraphFormattingExtension,
      SectionBreakExtension,
      StarterKit.configure({
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
        },
      }),
      SubscriptExtension,
      SuperscriptExtension,
      TableOfContentsExtension,
      TaskItem.configure({ nested: true }),
      TaskList,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextBoxExtension,
      TextStyle,
      ToggleHeadingExtension,
      ToggleSectionExtension,
      TrackChangesExtension,
    ],
    immediatelyRender: false,
  });

  // Live linked Document Styles injected scoped to the active editor canvas.
  const ds = pageSettings.documentStyles;
  const scopedStylesCss = pageSettings.darkPageCanvas
    ? ''
    : `
      .slate-doc-canvas .tiptap p { font-family: "${ds.normal.fontFamily}", sans-serif; font-size: ${ds.normal.fontSize}; line-height: ${ds.normal.lineHeight}; }
      .slate-doc-canvas .tiptap h1 { font-family: "${ds.h1.fontFamily}", sans-serif; font-size: ${ds.h1.fontSize}; color: ${ds.h1.color}; font-weight: ${ds.h1.fontWeight}; line-height: ${ds.h1.lineHeight}; }
      .slate-doc-canvas .tiptap h2 { font-family: "${ds.h2.fontFamily}", sans-serif; font-size: ${ds.h2.fontSize}; color: ${ds.h2.color}; font-weight: ${ds.h2.fontWeight}; line-height: ${ds.h2.lineHeight}; }
      .slate-doc-canvas .tiptap h3 { font-family: "${ds.h3.fontFamily}", sans-serif; font-size: ${ds.h3.fontSize}; color: ${ds.h3.color}; font-weight: ${ds.h3.fontWeight}; line-height: ${ds.h3.lineHeight}; }
      .slate-doc-canvas .tiptap blockquote { font-family: "${ds.quote.fontFamily}", serif; font-size: ${ds.quote.fontSize}; color: ${ds.quote.color}; line-height: ${ds.quote.lineHeight}; }
    `;

  const scale = zoom / 100;

  return (
    <div
      className={cn(
        'w-full overflow-x-auto bg-transparent print:overflow-visible print:bg-white print:p-0',
        mobilePrintLayout ? 'px-2 sm:px-4' : 'px-0 sm:px-4',
      )}
    >
      <style>{scopedStylesCss}</style>

      {showRuler && (
        <div className={cn('mx-auto justify-center', mobilePrintLayout ? 'flex' : 'hidden md:flex')}>
          <div className="hidden w-6 shrink-0 lg:block" />
          <Ruler />
        </div>
      )}

      <div className="mx-auto flex justify-center pb-2 pt-0 sm:pb-4 print:w-full print:min-w-0 print:py-0">
        {showRuler && <VerticalRuler height={measuredHeight} scale={scale} />}

        <div
          ref={sheetRef}
          className={cn(
            'slate-doc-canvas relative shrink-0 rounded-[6px] print:!transform-none print:rounded-none print:!shadow-none',
            !mobilePrintLayout && 'slate-mobile-reflow',
          )}
          style={{
            width: `${pageWidth}px`,
            boxShadow: 'var(--paper-shadow)',
            marginRight: scale !== 1 ? `${(scale - 1) * pageWidth}px` : undefined,
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
            marginBottom: scale !== 1 ? `${(scale - 1) * measuredHeight}px` : undefined,
          }}
        >
          <BlockHandle />

          {/* Click-to-edit page header */}
          <input
            type="text"
            aria-label="Page header"
            value={pageSettings.differentFirstPage ? pageSettings.firstPageHeader : pageSettings.headerText}
            onChange={(e) =>
              updatePageSettings(pageSettings.differentFirstPage ? { firstPageHeader: e.target.value } : { headerText: e.target.value })
            }
            placeholder="Click to add header..."
            className={cn(
              'absolute inset-x-0 top-0 z-[3] h-7 bg-transparent text-center text-xs text-slate-400 opacity-0 transition hover:opacity-100 focus:opacity-100 focus:outline-none print:placeholder:text-transparent',
              !(pageSettings.headerText || pageSettings.firstPageHeader) && 'print:hidden',
              !(pageSettings.headerText || pageSettings.firstPageHeader) && !mobilePrintLayout && 'hidden md:block',
              (pageSettings.headerText || pageSettings.firstPageHeader) && 'opacity-100 print:opacity-100',
            )}
            style={{
              paddingLeft: leftMargin,
              paddingRight: rightMargin,
            }}
          />

          {pageSettings.watermarkText && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden">
              <span
                className="-rotate-45 select-none whitespace-nowrap text-7xl font-black uppercase tracking-widest text-slate-900"
                style={{ opacity: pageSettings.watermarkOpacity }}
              >
                {pageSettings.watermarkText}
              </span>
            </div>
          )}

          {/* Visual multi-page divider bands (Page 2..N) */}
          {totalPages > 1 &&
            Array.from({ length: totalPages - 1 }, (_, i) => {
              const y = (i + 1) * pageHeight;
              const pageNum = i + 2;
              const headerForPage = pageSettings.oddEvenHeaders && pageNum % 2 === 0 ? pageSettings.evenHeader : pageSettings.headerText;
              return (
                <div
                  key={pageNum}
                  aria-hidden="true"
                  style={{ top: y }}
                  className={cn(
                    'pointer-events-none absolute inset-x-0 z-[2] items-center justify-between border-t-2 border-dashed border-slate-300 bg-[#f9fbfd]/70 px-4 py-0.5 text-[10px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-950/70 print:hidden',
                    mobilePrintLayout ? 'flex' : 'hidden md:flex',
                  )}
                >
                  <span>{headerForPage || `Page ${pageNum}`}</span>
                  <span>
                    Page {pageNum} of {totalPages}
                  </span>
                </div>
              );
            })}

          <EditorContent editor={editor} />

          {/* Click-to-edit page footer with real Page X of Y */}
          <div
            className={cn(
              'absolute inset-x-0 bottom-0 z-[3] flex items-center justify-between py-1.5 text-xs text-slate-500',
              !(pageSettings.footerText || pageSettings.firstPageFooter || pageSettings.showPageNumbers) && 'print:hidden',
              !(pageSettings.footerText || pageSettings.firstPageFooter || pageSettings.showPageNumbers) &&
                !mobilePrintLayout &&
                'hidden md:flex',
            )}
            style={{ paddingLeft: leftMargin, paddingRight: rightMargin }}
          >
            <input
              type="text"
              aria-label="Page footer"
              value={pageSettings.differentFirstPage ? pageSettings.firstPageFooter : pageSettings.footerText}
              onChange={(e) =>
                updatePageSettings(pageSettings.differentFirstPage ? { firstPageFooter: e.target.value } : { footerText: e.target.value })
              }
              placeholder="Click to add footer..."
              className={cn(
                'flex-1 bg-transparent text-xs text-slate-500 opacity-0 transition hover:opacity-100 focus:opacity-100 focus:outline-none print:placeholder:text-transparent',
                !(pageSettings.footerText || pageSettings.firstPageFooter) && 'print:hidden',
                (pageSettings.footerText || pageSettings.firstPageFooter) && 'opacity-100 print:opacity-100',
              )}
            />
            {pageSettings.showPageNumbers && <span className="shrink-0 font-medium">Page 1 of {totalPages}</span>}
          </div>
        </div>
      </div>
    </div>
  );
};
