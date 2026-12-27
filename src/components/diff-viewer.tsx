'use client';

import { useMemo } from 'react';

import { computeInlineDiff } from '@/lib/diff';
import { cn } from '@/lib/utils';
import type { DiffLine, InlineDiffPart } from '@/types/document';

export const DiffStatBar = ({ additions, deletions }: { additions: number; deletions: number }) => {
  const total = additions + deletions;
  const slots = 5;
  const greenSlots = total === 0 ? 0 : Math.round((additions / total) * slots);
  const redSlots = total === 0 ? 0 : Math.min(slots - greenSlots, Math.round((deletions / total) * slots));
  const neutralSlots = Math.max(0, slots - greenSlots - redSlots);

  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: greenSlots }).map((_, i) => (
        <span key={`g-${i}`} className="size-2 rounded-[1px] bg-emerald-500" />
      ))}
      {Array.from({ length: redSlots }).map((_, i) => (
        <span key={`r-${i}`} className="size-2 rounded-[1px] bg-rose-500" />
      ))}
      {Array.from({ length: neutralSlots }).map((_, i) => (
        <span key={`n-${i}`} className="size-2 rounded-[1px] bg-slate-200" />
      ))}
    </span>
  );
};

interface AnnotatedDiffLine extends DiffLine {
  parts?: InlineDiffPart[];
}

function annotateInlineChanges(lines: DiffLine[]): AnnotatedDiffLine[] {
  const result: AnnotatedDiffLine[] = lines.map((line) => ({ ...line }));

  let i = 0;
  while (i < result.length) {
    if (result[i].type === 'delete') {
      const delStart = i;
      while (i < result.length && result[i].type === 'delete') i++;
      const delEnd = i;

      const insStart = i;
      while (i < result.length && result[i].type === 'insert') i++;
      const insEnd = i;

      const pairCount = Math.min(delEnd - delStart, insEnd - insStart);
      for (let k = 0; k < pairCount; k++) {
        const delLine = result[delStart + k];
        const insLine = result[insStart + k];
        const { oldParts, newParts } = computeInlineDiff(delLine.content, insLine.content);
        delLine.parts = oldParts;
        insLine.parts = newParts;
      }
    } else {
      i++;
    }
  }

  return result;
}

interface DiffViewerProps {
  lines: DiffLine[];
  additions: number;
  deletions: number;
  className?: string;
}

export const DiffViewer = ({ lines, additions, deletions, className }: DiffViewerProps) => {
  const annotated = useMemo(() => annotateInlineChanges(lines), [lines]);

  if (lines.length === 0) {
    return <div className="rounded-md border bg-slate-50 p-6 text-center text-sm text-muted-foreground">Empty content.</div>;
  }

  if (additions === 0 && deletions === 0) {
    return (
      <div className="rounded-md border bg-slate-50 p-6 text-center text-sm text-muted-foreground">
        No differences between these versions.
      </div>
    );
  }

  return (
    <div className={cn('overflow-auto rounded-md border border-slate-200 bg-white font-mono text-[12.5px] leading-5', className)}>
      <table className="w-full min-w-max border-collapse">
        <tbody>
          {annotated.map((line, index) => {
            const isInsert = line.type === 'insert';
            const isDelete = line.type === 'delete';

            return (
              <tr
                key={`${line.type}-${index}`}
                className={cn(isInsert && 'bg-emerald-50 text-emerald-950', isDelete && 'bg-rose-50 text-rose-950')}
              >
                <td
                  className={cn(
                    'w-11 select-none border-r border-slate-200 px-2 py-0.5 text-right text-[11px] text-slate-400',
                    isInsert && 'bg-emerald-100/70 text-emerald-700',
                    isDelete && 'bg-rose-100/70 text-rose-700',
                  )}
                >
                  {line.oldLineNumber ?? ''}
                </td>
                <td
                  className={cn(
                    'w-11 select-none border-r border-slate-200 px-2 py-0.5 text-right text-[11px] text-slate-400',
                    isInsert && 'bg-emerald-100/70 text-emerald-700',
                    isDelete && 'bg-rose-100/70 text-rose-700',
                  )}
                >
                  {line.newLineNumber ?? ''}
                </td>
                <td
                  className={cn(
                    'w-6 select-none px-1.5 py-0.5 text-center font-semibold',
                    isInsert && 'text-emerald-700',
                    isDelete && 'text-rose-700',
                    !isInsert && !isDelete && 'text-slate-300',
                  )}
                >
                  {isInsert ? '+' : isDelete ? '-' : ' '}
                </td>
                <td className="whitespace-pre px-2 py-0.5">
                  {line.parts
                    ? line.parts.map((part, pIdx) => (
                        <span
                          key={pIdx}
                          className={cn(
                            part.type === 'insert' && 'rounded-[2px] bg-emerald-200/90',
                            part.type === 'delete' && 'rounded-[2px] bg-rose-200/90',
                          )}
                        >
                          {part.text}
                        </span>
                      ))
                    : line.content || '\u00A0'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
