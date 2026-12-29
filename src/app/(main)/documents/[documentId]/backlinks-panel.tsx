'use client';

import { ArrowUpRightIcon, Link2Icon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { getDocumentPath } from '@/lib/document-url';

import { useDocument } from './document-context';

interface BacklinkItem {
  id: string;
  publicId?: string | null;
  title: string;
}

export const BacklinksPanel = () => {
  const { document: doc } = useDocument();
  const [backlinks, setBacklinks] = useState<BacklinkItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/documents/${encodeURIComponent(doc.id)}/backlinks`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { backlinks: [] }))
      .then((data: { backlinks?: BacklinkItem[] }) => {
        if (!cancelled) setBacklinks(data.backlinks ?? []);
      })
      .catch(() => {
        if (!cancelled) setBacklinks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [doc.id]);

  if (backlinks.length === 0) return null;

  return (
    <section className="mx-auto mt-4 w-full max-w-[816px] rounded-[16px] border border-[var(--ws-border)] bg-[var(--ws-surface)] px-5 py-3.5 text-xs text-[var(--ws-text)] shadow-sm print:hidden">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
        <Link2Icon className="size-3.5 text-[#7272AB]" /> Linked from
      </div>
      <div className="flex flex-wrap gap-2">
        {backlinks.map((item) => (
          <Link
            key={item.id}
            href={getDocumentPath(item)}
            className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] px-2.5 py-1 font-medium text-[var(--ws-text)] transition-colors duration-150 hover:border-[#7272AB]/60 hover:bg-[var(--accent-soft)]"
          >
            {item.title}
            <ArrowUpRightIcon className="size-3" />
          </Link>
        ))}
      </div>
    </section>
  );
};
