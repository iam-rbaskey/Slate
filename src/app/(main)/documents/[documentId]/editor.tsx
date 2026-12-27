'use client';

import CodeBlock from '@tiptap/extension-code-block';
import FontFamily from '@tiptap/extension-font-family';
import Highlight from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { EditorContent, ReactNodeViewRenderer, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { CheckIcon, CopyIcon, EyeIcon, PencilIcon, Wand2Icon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import ImageResize from 'tiptap-extension-resize-image';

import { CodeBlockView } from '@/components/code-block-view';
import { Button } from '@/components/ui/button';
import { editorWidth } from '@/config/editor';
import { FontSizeExtension } from '@/extensions/font-size';
import { LineHeightExtension } from '@/extensions/line-height';
import { TOKEN_CLASS_MAP, tokenizeCodeLine } from '@/lib/code-languages';
import { buildCodeSnippetHtml, htmlToMarkdown, isTiptapDocJson, markdownToHtml } from '@/lib/importers';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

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

const HighlightedJsonView = ({ text }: { text: string }) => {
  const lines = useMemo(() => text.split('\n'), [text]);

  return (
    <pre className="m-0 overflow-x-auto rounded-md border border-slate-800 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed">
      {lines.map((line, lineIndex) => {
        const tokens = tokenizeCodeLine(line, 'json');
        return (
          <div key={lineIndex} className="flex min-w-max">
            <span className="mr-4 inline-block w-10 select-none text-right text-slate-600">{lineIndex + 1}</span>
            <span>
              {tokens.map((token, idx) => (
                <span key={idx} className={TOKEN_CLASS_MAP[token.type]}>
                  {token.text}
                </span>
              ))}
              {line.length === 0 && '\u00A0'}
            </span>
          </div>
        );
      })}
    </pre>
  );
};

interface EditorProps {
  initialContent?: string;
}

export const Editor = ({ initialContent = '' }: EditorProps) => {
  const setEditor = useEditorStore((state) => state.setEditor);
  const notifyChange = useEditorStore((state) => state.notifyChange);
  const { leftMargin, rightMargin, scheduleSave, savePatch, viewMode, setViewMode } = useDocument();

  const rafRef = useRef<number | null>(null);
  const [markdownDraft, setMarkdownDraft] = useState('');
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonEditing, setJsonEditing] = useState(false);
  const [copiedSource, setCopiedSource] = useState(false);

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
        style: `width: ${editorWidth}px; padding-left: ${leftMargin}px; padding-right: ${rightMargin}px`,
        class: 'focus:outline-none print:border-0 bg-white border border-[#c7c7c7] flex flex-col min-h-[1054px] py-10 cursor-text',
      },
    },
    extensions: [
      Color,
      CustomCodeBlock,
      FontFamily,
      FontSizeExtension,
      Highlight.configure({ multicolor: true }),
      ImageResize,
      LineHeightExtension,
      StarterKit.configure({
        codeBlock: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
        },
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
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

  useEffect(() => {
    if (!editor) return;
    if (viewMode === 'markdown') {
      setMarkdownDraft(htmlToMarkdown(editor.getHTML()));
    } else if (viewMode === 'json') {
      setJsonDraft(JSON.stringify(editor.getJSON(), null, 2));
      setJsonEditing(false);
    }
  }, [editor, viewMode]);

  const handleCopySource = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSource(true);
      setTimeout(() => setCopiedSource(false), 1500);
    } catch {
      toast.error('Failed to copy.');
    }
  };

  const handleApplyMarkdown = async () => {
    if (!editor) return;
    const html = markdownToHtml(markdownDraft);
    editor.commands.setContent(html, { emitUpdate: false });
    notifyChange();
    await savePatch({ content: editor.getHTML() });
    setViewMode('rich');
    toast.success('Markdown applied to document.');
  };

  const handleFormatJsonDraft = () => {
    try {
      setJsonDraft(JSON.stringify(JSON.parse(jsonDraft), null, 2));
      toast.success('JSON formatted.');
    } catch {
      toast.error('Invalid JSON syntax.');
    }
  };

  const handleApplyJson = async () => {
    if (!editor) return;
    try {
      const parsed: unknown = JSON.parse(jsonDraft);
      if (isTiptapDocJson(parsed)) {
        editor.commands.setContent(parsed, { emitUpdate: false });
      } else {
        const pretty = JSON.stringify(parsed, null, 2);
        editor.commands.setContent(buildCodeSnippetHtml(pretty, 'json'), { emitUpdate: false });
      }
      notifyChange();
      await savePatch({ content: editor.getHTML() });
      setViewMode('rich');
      toast.success('JSON applied to document.');
    } catch {
      toast.error('Invalid JSON syntax — fix errors before applying.');
    }
  };

  return (
    <div className="size-full overflow-x-auto bg-[#f9fbfd] px-4 print:overflow-visible print:bg-white print:p-0">
      <div className={cn(viewMode !== 'rich' && 'hidden')}>
        <Ruler />

        <div
          className="mx-auto flex min-w-max justify-center py-4 print:w-full print:min-w-0 print:py-0"
          style={{ width: `${editorWidth}px` }}
        >
          <EditorContent editor={editor} />
        </div>
      </div>

      {viewMode === 'markdown' && (
        <div className="mx-auto my-4 flex max-w-4xl flex-col gap-3 rounded-lg border bg-white p-4 shadow-sm print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div>
              <h2 className="text-sm font-semibold">Markdown Source</h2>
              <p className="text-xs text-muted-foreground">Read or edit your document as Markdown and apply changes back.</p>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => void handleCopySource(markdownDraft)}>
                {copiedSource ? <CheckIcon className="size-4 text-emerald-600" /> : <CopyIcon className="size-4" />}
                {copiedSource ? 'Copied' : 'Copy'}
              </Button>
              <Button type="button" size="sm" onClick={() => void handleApplyMarkdown()}>
                Apply to Document
              </Button>
            </div>
          </div>

          <textarea
            aria-label="Markdown source"
            spellCheck={false}
            value={markdownDraft}
            onChange={(e) => setMarkdownDraft(e.target.value)}
            className="min-h-[68vh] w-full resize-y rounded-md border bg-slate-50 p-4 font-mono text-[13px] leading-relaxed text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      )}

      {viewMode === 'json' && (
        <div className="mx-auto my-4 flex max-w-4xl flex-col gap-3 rounded-lg border bg-white p-4 shadow-sm print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div>
              <h2 className="text-sm font-semibold">JSON Inspector</h2>
              <p className="text-xs text-muted-foreground">
                Inspect syntax-highlighted document JSON, or edit Tiptap/raw JSON and apply it.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setJsonEditing((prev) => !prev)}>
                {jsonEditing ? <EyeIcon className="size-4" /> : <PencilIcon className="size-4" />}
                {jsonEditing ? 'Preview' : 'Edit'}
              </Button>
              {jsonEditing && (
                <Button type="button" variant="outline" size="sm" onClick={handleFormatJsonDraft}>
                  <Wand2Icon className="size-4" />
                  Format
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={() => void handleCopySource(jsonDraft)}>
                {copiedSource ? <CheckIcon className="size-4 text-emerald-600" /> : <CopyIcon className="size-4" />}
                {copiedSource ? 'Copied' : 'Copy'}
              </Button>
              {jsonEditing && (
                <Button type="button" size="sm" onClick={() => void handleApplyJson()}>
                  Apply to Document
                </Button>
              )}
            </div>
          </div>

          {jsonEditing ? (
            <textarea
              aria-label="JSON source"
              spellCheck={false}
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              className="min-h-[68vh] w-full resize-y rounded-md border border-slate-700 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          ) : (
            <div className="max-h-[72vh] overflow-auto">
              <HighlightedJsonView text={jsonDraft} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
