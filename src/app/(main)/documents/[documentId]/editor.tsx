'use client';

import CodeBlock from '@tiptap/extension-code-block';
import FontFamily from '@tiptap/extension-font-family';
import Highlight from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Table, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { EditorContent, ReactNodeViewRenderer, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useCallback, useEffect, useRef } from 'react';
import ImageResize from 'tiptap-extension-resize-image';

import { CodeBlockView } from '@/components/code-block-view';
import { FindReplaceExtension } from '@/extensions/find-replace';
import { FontSizeExtension } from '@/extensions/font-size';
import { LineHeightExtension } from '@/extensions/line-height';
import { PageBreakExtension } from '@/extensions/page-break';
import { ParagraphFormattingExtension } from '@/extensions/paragraph-formatting';
import { CustomTableCell, CustomTableHeader } from '@/extensions/table-cell-bg';
import { SubscriptExtension, SuperscriptExtension } from '@/extensions/text-scripts';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import { getPageDimensions } from '@/types/page-settings';

import { useDocument } from './document-context';
import { Ruler } from './ruler';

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
  const { leftMargin, rightMargin, scheduleSave, pageSettings, zoom, showRuler, showFormattingMarks } = useDocument();

  const rafRef = useRef<number | null>(null);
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

  const borderStyleClass =
    pageSettings.pageBorder === 'thin'
      ? 'border border-slate-700'
      : pageSettings.pageBorder === 'double'
        ? 'border-4 border-double border-slate-700'
        : pageSettings.pageBorder === 'accent'
          ? 'border-2 border-indigo-500 ring-1 ring-inset ring-indigo-200'
          : 'border border-[#c7c7c7]';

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
    onTransaction: () => {
      scheduleToolbarSync();
    },
    onFocus: () => {
      scheduleToolbarSync();
    },
    onBlur: () => {
      scheduleToolbarSync();
    },
    onContentError: () => {
      scheduleToolbarSync();
    },
    onDestroy: () => {
      setEditor(null);
    },
    autofocus: true,
    editorProps: {
      attributes: {
        style: [
          `width: ${pageWidth}px`,
          `min-height: ${pageHeight}px`,
          `padding-left: ${leftMargin}px`,
          `padding-right: ${rightMargin}px`,
          `padding-top: ${pageSettings.headerText ? pageSettings.topMargin + 28 : pageSettings.topMargin}px`,
          `padding-bottom: ${pageSettings.footerText || pageSettings.showPageNumbers ? pageSettings.bottomMargin + 28 : pageSettings.bottomMargin}px`,
          `background-color: ${pageSettings.pageColor}`,
          pageSettings.columns > 1 ? `column-count: ${pageSettings.columns}; column-gap: 32px` : '',
        ]
          .filter(Boolean)
          .join('; '),
        class: cn(
          'focus:outline-none print:border-0 flex flex-col cursor-text shadow-sm',
          borderStyleClass,
          showFormattingMarks && 'show-formatting-marks',
        ),
      },
    },
    extensions: [
      Color,
      CustomCodeBlock,
      FindReplaceExtension,
      FontFamily,
      FontSizeExtension,
      Highlight.configure({ multicolor: true }),
      ImageResize,
      LineHeightExtension,
      PageBreakExtension,
      ParagraphFormattingExtension,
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
      Table.configure({
        resizable: true,
      }),
      TableRow,
      CustomTableHeader,
      CustomTableCell,
      TaskItem.configure({
        nested: true,
      }),
      TaskList,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TextStyle,
    ],
    immediatelyRender: false,
  });

  const scale = zoom / 100;

  return (
    <div className="size-full overflow-x-auto bg-[#f9fbfd] px-4 print:overflow-visible print:bg-white print:p-0">
      {showRuler && <Ruler />}

      <div className="mx-auto flex justify-center py-4 print:w-full print:min-w-0 print:py-0">
        <div
          className="relative print:!transform-none"
          style={{
            width: `${pageWidth}px`,
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top center',
            marginBottom: scale > 1 ? `${(scale - 1) * pageHeight}px` : undefined,
          }}
        >
          {pageSettings.headerText && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-[2] truncate px-8 py-2 text-center text-xs text-slate-500"
              style={{ paddingLeft: leftMargin, paddingRight: rightMargin }}
            >
              {pageSettings.headerText}
            </div>
          )}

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

          <EditorContent editor={editor} />

          {(pageSettings.footerText || pageSettings.showPageNumbers) && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex items-center justify-between py-2 text-xs text-slate-500"
              style={{ paddingLeft: leftMargin, paddingRight: rightMargin }}
            >
              <span className="truncate">{pageSettings.footerText}</span>
              {pageSettings.showPageNumbers && <span className="shrink-0 font-medium">Page 1</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
