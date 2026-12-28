'use client';

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { ExternalLinkIcon, GlobeIcon, Trash2Icon } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { parseEmbedUrl } from '@/lib/embed-utils';
import { cn } from '@/lib/utils';

export const EmbedNodeView = ({ node, deleteNode, selected }: NodeViewProps) => {
  const url = String(node.attrs.url ?? '');
  const label = String(node.attrs.label ?? '');
  const parsed = useMemo(() => parseEmbedUrl(url), [url]);

  if (!parsed) {
    return (
      <NodeViewWrapper
        contentEditable={false}
        className="my-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
      >
        Invalid embed URL.
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper
      contentEditable={false}
      className={cn(
        'my-4 overflow-hidden rounded-lg border bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900',
        selected ? 'border-indigo-500 ring-1 ring-indigo-300' : 'border-slate-200',
      )}
    >
      {parsed.embedUrl ? (
        <div className="relative">
          <iframe
            src={parsed.embedUrl}
            title={label || parsed.domain}
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-[340px] w-full border-0"
          />
          <div className="flex items-center justify-between border-t bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 print:hidden">
            <a
              href={parsed.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:underline"
            >
              <ExternalLinkIcon className="size-3" /> {label || parsed.domain}
            </a>
            <Button type="button" variant="ghost" size="icon" className="size-6 text-rose-600" onClick={() => deleteNode()}>
              <Trash2Icon className="size-3" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <a
            href={parsed.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-3 hover:opacity-80"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <GlobeIcon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{label || parsed.domain}</span>
              <span className="block truncate text-xs text-slate-500">{parsed.originalUrl}</span>
            </span>
          </a>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 shrink-0 text-rose-600 print:hidden"
            onClick={() => deleteNode()}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        </div>
      )}
    </NodeViewWrapper>
  );
};
