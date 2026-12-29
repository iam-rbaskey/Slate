'use client';

import { FilePlusIcon, FileTextIcon, MoonIcon, SearchIcon, StarIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { toggleTheme } from '@/components/app-bootstrap';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getDocumentPath } from '@/lib/document-url';
import { createDocument, listDocuments } from '@/lib/documents-api';
import { cn } from '@/lib/utils';
import type { DocumentSummary } from '@/types/document';

interface QuickSwitcherProps {
  extraActions?: Array<{ id: string; label: string; hint?: string; onSelect: () => void }>;
}

export const QuickSwitcher = ({ extraActions = [] }: QuickSwitcherProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    void listDocuments({ limit: 50, view: 'all' })
      .then((res) => setDocs(res.items))
      .catch(() => setDocs([]));
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const docMatches = docs
      .filter((d) => !q || d.title.toLowerCase().includes(q) || (d.folder ?? '').toLowerCase().includes(q))
      .slice(0, 10)
      .map((d) => ({
        id: `doc-${d.id}`,
        label: d.title,
        hint: d.folder || (d.isStarred ? 'Starred' : 'Document'),
        icon: d.isStarred ? StarIcon : FileTextIcon,
        run: () => router.push(getDocumentPath(d)),
      }));

    const baseActions = [
      {
        id: 'new-doc',
        label: 'Create new document',
        hint: 'Action',
        icon: FilePlusIcon,
        run: () => {
          void createDocument({ title: 'Untitled Document', initialContent: '' })
            .then((doc) => router.push(getDocumentPath(doc)))
            .catch(() => toast.error('Failed to create document.'));
        },
      },
      {
        id: 'toggle-dark',
        label: 'Toggle dark / light UI theme',
        hint: 'Action',
        icon: MoonIcon,
        run: () => {
          toggleTheme();
        },
      },
      ...extraActions.map((a) => ({ id: a.id, label: a.label, hint: a.hint ?? 'Action', icon: SearchIcon, run: a.onSelect })),
    ].filter((a) => !q || a.label.toLowerCase().includes(q));

    return [...docMatches, ...baseActions];
  }, [docs, query, router, extraActions]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].run();
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg gap-2 p-3">
        <DialogHeader className="sr-only">
          <DialogTitle>Quick Switcher</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2 border-b border-[var(--ws-border)] px-1 pb-2">
          <SearchIcon className="size-4 text-[var(--ws-text-muted)]" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search documents, folders, or actions… (⌘K)"
            className="h-8 border-none bg-transparent shadow-none focus-visible:ring-0"
          />
        </div>

        <ul className="max-h-72 overflow-y-auto py-1">
          {items.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-[var(--ws-text-muted)]">No matching documents or actions.</li>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      item.run();
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-xs transition-colors duration-150',
                      idx === activeIndex
                        ? 'bg-[#7272AB] text-[#FCFCFC]'
                        : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-hover)]',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon className={cn('size-3.5 shrink-0', idx === activeIndex ? 'text-[#FCFCFC]' : 'text-[var(--ws-text-muted)]')} />
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    <span className={cn('shrink-0 text-[10px]', idx === activeIndex ? 'text-[#FCFCFC]/80' : 'text-[var(--ws-text-muted)]')}>
                      {item.hint}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
};
