'use client';

import { NodeViewContent, type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { CheckIcon, CopyIcon, Wand2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { CODE_LANGUAGES } from '@/lib/code-languages';

export const CodeBlockView = ({ node, updateAttributes, editor, getPos }: NodeViewProps) => {
  const [copied, setCopied] = useState(false);
  const language = (node.attrs.language as string | undefined) || 'text';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Failed to copy code.');
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(node.textContent);
      const formatted = JSON.stringify(parsed, null, 2);
      const pos = typeof getPos === 'function' ? getPos() : undefined;
      if (pos === undefined) return;

      const from = pos + 1;
      const to = pos + 1 + node.content.size;
      editor.chain().focus().insertContentAt({ from, to }, { type: 'text', text: formatted }).run();
      toast.success('JSON formatted.');
    } catch {
      toast.error('Invalid JSON — could not format.');
    }
  };

  return (
    <NodeViewWrapper className="my-4 overflow-hidden rounded-md border border-slate-700 bg-slate-950 text-slate-100 shadow-sm">
      <div
        contentEditable={false}
        className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-300"
      >
        <select
          aria-label="Code language"
          value={language}
          onChange={(e) => updateAttributes({ language: e.target.value })}
          className="cursor-pointer rounded bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
        >
          {CODE_LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          {language === 'json' && (
            <button
              type="button"
              onClick={handleFormatJson}
              title="Format JSON"
              className="flex items-center gap-1 rounded px-2 py-0.5 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <Wand2Icon className="size-3.5" />
              Format
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            className="flex items-center gap-1 rounded px-2 py-0.5 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            {copied ? (
              <>
                <CheckIcon className="size-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <CopyIcon className="size-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="m-0 overflow-x-auto bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100">
        <NodeViewContent as="div" className="font-mono outline-none" />
      </pre>
    </NodeViewWrapper>
  );
};
