import { format } from 'date-fns';
import { FileCode2Icon, FileJsonIcon, FileTextIcon, LayoutGridIcon, ListIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SiGoogledocs } from 'react-icons/si';

import { FullscreenLoader } from '@/components/fullscreen-loader';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { DocumentSummary } from '@/types/document';

import { DocumentMenu } from './document-menu';
import { DocumentRow } from './document-row';

export type DocumentsTableStatus = 'loading' | 'loadingMore' | 'canLoadMore' | 'exhausted';
type SortOption = 'updated' | 'title-asc' | 'title-desc' | 'created';

interface DocumentsTableProps {
  documents: DocumentSummary[];
  loadMore: () => void;
  status: DocumentsTableStatus;
  onChanged: () => void;
}

export const DocumentsTable = ({ documents, loadMore, status, onChanged }: DocumentsTableProps) => {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  const sortedDocuments = useMemo(() => {
    const copy = documents.slice();
    if (sortBy === 'title-asc') copy.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'title-desc') copy.sort((a, b) => b.title.localeCompare(a.title));
    else if (sortBy === 'created') copy.sort((a, b) => b.createdAt - a.createdAt);
    else copy.sort((a, b) => b.updatedAt - a.updatedAt);
    return copy;
  }, [documents, sortBy]);

  return (
    <div className="mx-auto flex max-w-screen-xl flex-col gap-5 px-6 py-6 sm:px-12 md:px-16">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-700">Recent documents</h3>

        <div className="flex items-center gap-2">
          <select
            aria-label="Sort documents"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-8 rounded-md border bg-white px-2 text-xs text-slate-700"
          >
            <option value="updated">Last updated</option>
            <option value="created">Date created</option>
            <option value="title-asc">Name (A–Z)</option>
            <option value="title-desc">Name (Z–A)</option>
          </select>

          <div className="flex items-center rounded-md border bg-white p-0.5">
            <button
              type="button"
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={cn('rounded p-1', viewMode === 'list' ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-700')}
            >
              <ListIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={cn('rounded p-1', viewMode === 'grid' ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-700')}
            >
              <LayoutGridIcon className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {status === 'loading' ? (
        <FullscreenLoader className="h-24 min-h-full" />
      ) : viewMode === 'list' ? (
        <>
          <Table>
            <TableHeader>
              <TableRow className="border-none hover:bg-transparent">
                <TableHead>&nbsp;</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Storage</TableHead>
                <TableHead className="hidden md:table-cell">Updated</TableHead>
                <TableHead className="text-right">&nbsp;</TableHead>
              </TableRow>
            </TableHeader>

            {sortedDocuments.length === 0 ? (
              <TableBody>
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No documents found.
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : (
              <TableBody>
                {sortedDocuments.map((document) => (
                  <DocumentRow key={document.id} document={document} onChanged={onChanged} />
                ))}
              </TableBody>
            )}
          </Table>

          {sortedDocuments.length > 0 && (
            <div className="flex items-center justify-center">
              <Button variant="ghost" size="sm" onClick={loadMore} disabled={status !== 'canLoadMore'}>
                {status === 'loadingMore' || status === 'canLoadMore' ? 'Load more' : 'End of results'}
              </Button>
            </div>
          )}
        </>
      ) : sortedDocuments.length === 0 ? (
        <div className="rounded-lg border py-12 text-center text-sm text-muted-foreground">No documents found.</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {sortedDocuments.map((doc) => (
              <div
                key={doc.id}
                onClick={() => router.push(`/documents/${doc.id}`)}
                className="group flex cursor-pointer flex-col justify-between rounded-lg border bg-white p-4 transition hover:border-indigo-400 hover:shadow-sm"
              >
                <div className="mb-4 flex items-center justify-between">
                  {doc.kind === 'json' ? (
                    <FileJsonIcon className="size-8 text-amber-600" />
                  ) : doc.kind === 'markdown' ? (
                    <FileTextIcon className="size-8 text-indigo-600" />
                  ) : doc.kind === 'code' ? (
                    <FileCode2Icon className="size-8 text-slate-700" />
                  ) : (
                    <SiGoogledocs className="size-8 fill-blue-500" />
                  )}

                  <DocumentMenu
                    documentId={doc.id}
                    title={doc.title}
                    onNewTab={() => window.open(`/documents/${doc.id}`, '_blank', 'noopener,noreferrer')}
                    onChanged={onChanged}
                  />
                </div>

                <div>
                  <p className="truncate text-sm font-semibold text-slate-900">{doc.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Updated {format(new Date(doc.updatedAt), 'MMM dd, yyyy')}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center">
            <Button variant="ghost" size="sm" onClick={loadMore} disabled={status !== 'canLoadMore'}>
              {status === 'loadingMore' || status === 'canLoadMore' ? 'Load more' : 'End of results'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
