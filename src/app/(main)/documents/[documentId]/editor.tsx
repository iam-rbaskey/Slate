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
import { PaginationExtension, createPaginationPlugin, paginationPluginKey } from '@/extensions/pagination';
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
import { type PageGeometry, computePageGeometry } from '@/lib/pagination-geometry';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/lib/plans';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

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
  const setPaginationState = useEditorStore((state) => state.setPaginationState);
  const {
    leftMargin,
    rightMargin,
    scheduleSave,
    pageSettings,
    updatePageSettings,
    zoom,
    totalPages,
    setTotalPages,
    setCurrentPage,
    showRuler,
    showFormattingMarks,
    mobilePrintLayout,
  } = useDocument();

  const rafRef = useRef<number | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const paginationEnabled = !isMobileViewport || mobilePrintLayout;
  const geo = computePageGeometry(pageSettings, leftMargin, rightMargin, zoom);
  const { pageWidthPx: pageWidth, pageHeightPx: pageHeight, marginTopPx: topPad, marginBottomPx: bottomPad, pageGapPx, scale } = geo;
  const visiblePages = paginationEnabled ? Math.max(1, totalPages) : 1;
  const paperBg = pageSettings.darkPageCanvas ? '#2F2F2F' : pageSettings.pageColor === '#ffffff' ? '#FCFCFC' : pageSettings.pageColor;
  const totalCanvasHeight = paginationEnabled ? geo.totalCanvasHeight(visiblePages) : pageHeight;

  const geometryRef = useRef<PageGeometry & { enabled: boolean }>({ ...geo, enabled: paginationEnabled });
  geometryRef.current = { ...geo, enabled: paginationEnabled };

  const syncMetrics = useCallback(
    (nextTotal: number, nextCurrent: number) => {
      const safeTotal = Math.max(1, nextTotal);
      const safeCurrent = Math.max(1, Math.min(safeTotal, nextCurrent));
      setTotalPages(safeTotal);
      setCurrentPage(safeCurrent);
      setPaginationState(safeTotal, safeCurrent);
    },
    [setTotalPages, setCurrentPage, setPaginationState],
  );
  const syncMetricsRef = useRef(syncMetrics);
  syncMetricsRef.current = syncMetrics;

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
    onSelectionUpdate: () => {
      scheduleToolbarSync();
    },
    onTransaction: () => scheduleToolbarSync(),
    onFocus: () => scheduleToolbarSync(),
    onBlur: () => scheduleToolbarSync(),
    onContentError: () => scheduleToolbarSync(),
    onDestroy: () => {
      const current = useEditorStore.getState().editor;
      if (current?.isDestroyed) {
        setEditor(null);
      }
    },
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
          `padding-top: ${topPad}px`,
          `padding-bottom: ${bottomPad}px`,
          `background-color: ${paperBg}`,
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
      PaginationExtension.configure({
        getGeometry: () => geometryRef.current,
        onMetricsChange: (t, c) => syncMetricsRef.current(t, c),
      }),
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

  // Keep store editor reference and pagination plugin attached cleanly across Fast Refresh.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    setEditor(editor);
    notifyChange();
    if (!paginationPluginKey.getState(editor.state)) {
      editor.unregisterPlugin('slatePagination');
      editor.registerPlugin(
        createPaginationPlugin({
          getGeometry: () => geometryRef.current,
          onMetricsChange: (t, c) => syncMetricsRef.current(t, c),
        }),
      );
    }
    editor.view.dispatch(editor.state.tr.setMeta(paginationPluginKey, { force: true }).setMeta('addToHistory', false));
    return () => {
      if (useEditorStore.getState().editor === editor) {
        setEditor(null);
      }
    };
  }, [editor, setEditor, notifyChange]);

  // Re-run flow-aware pagination whenever page geometry, margins, headers/footers, columns, or zoom change.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (!paginationPluginKey.getState(editor.state)) return;
    editor.view.dispatch(editor.state.tr.setMeta(paginationPluginKey, { force: true }).setMeta('addToHistory', false));
  }, [
    editor,
    paginationEnabled,
    pageWidth,
    pageHeight,
    leftMargin,
    rightMargin,
    topPad,
    bottomPad,
    pageSettings.columns,
    pageSettings.hangingIndent,
    zoom,
  ]);

  // Live linked Document Styles + synchronized margins/dimensions for paginated desktop pages.
  const ds = pageSettings.documentStyles;
  const desktopSheetCss = paginationEnabled
    ? `
      .slate-doc-canvas .tiptap {
        width: ${pageWidth}px !important;
        min-height: ${totalCanvasHeight}px !important;
        padding-left: ${leftMargin}px !important;
        padding-right: ${rightMargin}px !important;
        padding-top: ${topPad}px !important;
        padding-bottom: ${bottomPad}px !important;
        background-color: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        column-count: ${pageSettings.columns > 1 ? pageSettings.columns : 'auto'};
        column-gap: ${pageSettings.columns > 1 ? '32px' : 'normal'};
        text-indent: ${pageSettings.hangingIndent > 0 ? `-${pageSettings.hangingIndent}px` : '0'};
      }
    `
    : '';
  const scopedStylesCss = pageSettings.darkPageCanvas
    ? desktopSheetCss
    : `
      ${desktopSheetCss}
      .slate-doc-canvas .tiptap p { font-family: "${ds.normal.fontFamily}", sans-serif; font-size: ${ds.normal.fontSize}; line-height: ${ds.normal.lineHeight}; }
      .slate-doc-canvas .tiptap h1 { font-family: "${ds.h1.fontFamily}", sans-serif; font-size: ${ds.h1.fontSize}; color: ${ds.h1.color}; font-weight: ${ds.h1.fontWeight}; line-height: ${ds.h1.lineHeight}; }
      .slate-doc-canvas .tiptap h2 { font-family: "${ds.h2.fontFamily}", sans-serif; font-size: ${ds.h2.fontSize}; color: ${ds.h2.color}; font-weight: ${ds.h2.fontWeight}; line-height: ${ds.h2.lineHeight}; }
      .slate-doc-canvas .tiptap h3 { font-family: "${ds.h3.fontFamily}", sans-serif; font-size: ${ds.h3.fontSize}; color: ${ds.h3.color}; font-weight: ${ds.h3.fontWeight}; line-height: ${ds.h3.lineHeight}; }
      .slate-doc-canvas .tiptap blockquote { font-family: "${ds.quote.fontFamily}", serif; font-size: ${ds.quote.fontSize}; color: ${ds.quote.color}; line-height: ${ds.quote.lineHeight}; }
    `;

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
        {showRuler && (
          <VerticalRuler
            height={totalCanvasHeight}
            scale={scale}
            pageHeightPx={pageHeight}
            pageGapPx={pageGapPx}
            totalPages={visiblePages}
            marginTopPx={topPad}
            marginBottomPx={bottomPad}
          />
        )}

        <div
          ref={sheetRef}
          className={cn(
            'slate-doc-canvas relative shrink-0 rounded-[6px] print:!transform-none print:rounded-none print:!shadow-none',
            !mobilePrintLayout && 'slate-mobile-reflow',
          )}
          style={{
            width: `${pageWidth}px`,
            minHeight: paginationEnabled ? `${totalCanvasHeight}px` : undefined,
            boxShadow: paginationEnabled ? 'none' : 'var(--paper-shadow)',
            marginRight: scale !== 1 ? `${(scale - 1) * pageWidth}px` : undefined,
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
            marginBottom: scale !== 1 ? `${(scale - 1) * totalCanvasHeight}px` : undefined,
          }}
        >
          {/* Physical floating sheet cards (Page 1..N) with headers, footers, page numbers & clean ambient gaps */}
          {paginationEnabled &&
            Array.from({ length: visiblePages }, (_, i) => {
              const pageNum = i + 1;
              const pageHeader = pageSettings.oddEvenHeaders && pageNum % 2 === 0 ? pageSettings.evenHeader : pageSettings.headerText;
              const isFirst = pageNum === 1;
              const isLast = pageNum === visiblePages;
              return (
                <div
                  key={`page-bg-${pageNum}`}
                  aria-hidden="true"
                  className={cn(
                    'slate-page-bg pointer-events-none absolute inset-x-0 z-0 flex flex-col justify-between rounded-[6px] print:hidden',
                    borderStyleClass,
                  )}
                  style={{
                    top: `${i * (pageHeight + pageGapPx)}px`,
                    height: `${pageHeight}px`,
                    backgroundColor: paperBg,
                    boxShadow: 'var(--paper-shadow)',
                  }}
                >
                  {/* Non-editable header mirror for Pages 2..N (Page 1 uses editable input above) */}
                  <div
                    className="flex h-7 items-center justify-center text-center text-xs text-slate-400"
                    style={{ paddingLeft: leftMargin, paddingRight: rightMargin }}
                  >
                    {!isFirst && pageHeader}
                  </div>

                  {pageSettings.watermarkText && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                      <span
                        className="-rotate-45 select-none whitespace-nowrap text-7xl font-black uppercase tracking-widest text-slate-900"
                        style={{ opacity: pageSettings.watermarkOpacity }}
                      >
                        {pageSettings.watermarkText}
                      </span>
                    </div>
                  )}

                  {/* Non-editable footer mirror for Pages 1..N-1 (last page uses editable input below) */}
                  <div
                    className="flex items-center justify-between py-1.5 text-xs text-slate-500"
                    style={{ paddingLeft: leftMargin, paddingRight: rightMargin }}
                  >
                    {!isLast && (
                      <>
                        <span className="truncate">
                          {isFirst && pageSettings.differentFirstPage ? pageSettings.firstPageFooter : pageSettings.footerText}
                        </span>
                        {pageSettings.showPageNumbers && (
                          <span className="shrink-0 font-medium">
                            Page {pageNum} of {visiblePages}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

          <BlockHandle />

          {/* Click-to-edit page 1 header */}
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

          {/* Mobile reflow watermark fallback (desktop renders watermark per page card above) */}
          {!paginationEnabled && pageSettings.watermarkText && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden">
              <span
                className="-rotate-45 select-none whitespace-nowrap text-7xl font-black uppercase tracking-widest text-slate-900"
                style={{ opacity: pageSettings.watermarkOpacity }}
              >
                {pageSettings.watermarkText}
              </span>
            </div>
          )}

          <div className="relative z-[1]">
            <EditorContent editor={editor} />
          </div>

          {/* Click-to-edit final page footer with accurate Page N of N */}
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
              value={visiblePages === 1 && pageSettings.differentFirstPage ? pageSettings.firstPageFooter : pageSettings.footerText}
              onChange={(e) =>
                updatePageSettings(
                  visiblePages === 1 && pageSettings.differentFirstPage
                    ? { firstPageFooter: e.target.value }
                    : { footerText: e.target.value },
                )
              }
              placeholder="Click to add footer..."
              className={cn(
                'flex-1 bg-transparent text-xs text-slate-500 opacity-0 transition hover:opacity-100 focus:opacity-100 focus:outline-none print:placeholder:text-transparent',
                !(pageSettings.footerText || pageSettings.firstPageFooter) && 'print:hidden',
                (pageSettings.footerText || pageSettings.firstPageFooter) && 'opacity-100 print:opacity-100',
              )}
            />
            {pageSettings.showPageNumbers && (
              <span className="shrink-0 font-medium">
                Page {visiblePages} of {visiblePages}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
