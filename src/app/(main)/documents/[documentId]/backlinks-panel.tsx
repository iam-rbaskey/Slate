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
    <section className="mx-auto mt-4 w-full max-w-[816px] rounded-md border bg-slate-50/70 px-5 py-3 text-xs dark:border-slate-700 dark:bg-slate-900 print:hidden">
      <div className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wide text-slate-500">
        <Link2Icon className="size-3.5" /> Linked from
      </div>
      <div className="flex flex-wrap gap-2">
        {backlinks.map((item) => (
          <Link
            key={item.id}
            href={getDocumentPath(item)}
            className="inline-flex items-center gap-1 rounded-md border bg-white px-2.5 py-1 font-medium text-indigo-700 hover:border-indigo-400 dark:bg-slate-800 dark:text-indigo-300"
          >
            {item.title}
            <ArrowUpRightIcon className="size-3" />
          </Link>
        ))}
      </div>
    </section>
  );
};
