'use client';

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import katex from 'katex';
import { Trash2Icon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const SNIPPETS = [
  { label: 'Fraction', value: '\\frac{a}{b}' },
  { label: 'Sqrt', value: '\\sqrt{x}' },
  { label: 'Sum', value: '\\sum_{i=1}^{n} x_i' },
  { label: 'Integral', value: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'Alpha', value: '\\alpha + \\beta' },
];

export const MathNodeView = ({ node, updateAttributes, deleteNode, selected }: NodeViewProps) => {
  const latex = String(node.attrs.latex ?? 'E = mc^2');
  const displayMode = node.type.name === 'mathBlock';
  const [editing, setEditing] = useState(false);

  const renderedHtml = useMemo(() => {
    try {
      return katex.renderToString(latex || '\\text{empty}', {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return (
    <NodeViewWrapper
      as={displayMode ? 'div' : 'span'}
      contentEditable={false}
      className={cn(
        'relative rounded transition',
        displayMode
          ? 'my-3 block border border-transparent px-3 py-2 text-center hover:border-indigo-200 hover:bg-indigo-50/40'
          : 'mx-0.5 inline-block px-1 hover:bg-indigo-50',
        selected && 'border-indigo-400 bg-indigo-50/60 ring-1 ring-indigo-300',
      )}
    >
      <span
        role="button"
        tabIndex={0}
        onClick={() => setEditing(true)}
        onKeyDown={(e) => e.key === 'Enter' && setEditing(true)}
        className="cursor-pointer"
        title="Click to edit equation"
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
      />

      {editing && (
        <div
          className={cn(
            'z-30 mt-2 flex flex-col gap-2 rounded-lg border bg-white p-2.5 text-left shadow-lg',
            displayMode ? 'mx-auto max-w-lg' : 'absolute left-0 top-full min-w-[300px]',
          )}
        >
          <div className="flex items-center gap-1.5">
            <Input
              autoFocus
              value={latex}
              onChange={(e) => updateAttributes({ latex: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') {
                  e.preventDefault();
                  setEditing(false);
                }
              }}
              placeholder="Enter LaTeX equation..."
              className="h-8 font-mono text-xs"
            />
            <Button type="button" size="sm" className="h-8 px-2.5 text-xs" onClick={() => setEditing(false)}>
              Done
            </Button>
            <Button type="button" variant="ghost" size="icon" className="size-8 text-rose-600" onClick={() => deleteNode()}>
              <Trash2Icon className="size-3.5" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1">
            {SNIPPETS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => updateAttributes({ latex: `${latex} ${s.value}`.trim() })}
                className="rounded border bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-indigo-50"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
};
