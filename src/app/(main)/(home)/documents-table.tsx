import { format } from 'date-fns';
import { FileCode2Icon, FileJsonIcon, FileTextIcon, FolderIcon, LayoutGridIcon, ListIcon, StarIcon, Trash2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SiGoogledocs } from 'react-icons/si';

import { FullscreenLoader } from '@/components/fullscreen-loader';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ThemedSelect } from '@/components/ui/themed-select';
import { getDocumentPath } from '@/lib/document-url';
import { FREE_PLAN_MONTHLY_LIMIT } from '@/lib/plans';
import { cn } from '@/lib/utils';
import type { DocumentSummary } from '@/types/document';

import { DocumentMenu } from './document-menu';
import { DocumentRow, ExpiryBadge } from './document-row';

export type DocumentsTableStatus = 'loading' | 'loadingMore' | 'canLoadMore' | 'exhausted';
export type WorkspaceView = 'all' | 'starred' | 'trash';
type SortOption = 'updated' | 'title-asc' | 'title-desc' | 'created';

interface DocumentsTableProps {
  documents: DocumentSummary[];
  loadMore: () => void;
  status: DocumentsTableStatus;
  onChanged: () => void;
  monthlyCreatedCount: number;
  activeView: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  activeFolder: string;
  onFolderChange: (folder: string) => void;
}

export const DocumentsTable = ({
  documents,
  loadMore,
  status,
  onChanged,
  monthlyCreatedCount,
  activeView,
  onViewChange,
  activeFolder,
  onFolderChange,
}: DocumentsTableProps) => {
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

  const folders = useMemo(() => {
    const set = new Set<string>();
    for (const doc of documents) {
      if (doc.folder) set.add(doc.folder);
    }
    if (activeFolder) set.add(activeFolder);
    return [...set].sort();
  }, [documents, activeFolder]);

  const atLimit = monthlyCreatedCount >= FREE_PLAN_MONTHLY_LIMIT;

  return (
    <div className="mx-auto flex max-w-screen-xl flex-col gap-5 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-10 sm:py-6 md:px-16">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-[11px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => {
                onViewChange('all');
                onFolderChange('');
              }}
              className={cn(
                'rounded-[9px] px-3 py-1 text-xs font-medium transition-colors duration-150',
                activeView === 'all' && !activeFolder
                  ? 'bg-[#7272AB] text-[#FCFCFC]'
                  : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]',
              )}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => {
                onViewChange('starred');
                onFolderChange('');
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-[9px] px-3 py-1 text-xs font-medium transition-colors duration-150',
                activeView === 'starred'
                  ? 'bg-[var(--accent-secondary-soft)] text-[#7899D4]'
                  : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]',
              )}
            >
              <StarIcon className="size-3" /> Starred
            </button>
            <button
              type="button"
              onClick={() => {
                onViewChange('trash');
                onFolderChange('');
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-[9px] px-3 py-1 text-xs font-medium transition-colors duration-150',
                activeView === 'trash'
                  ? 'bg-[var(--accent-secondary-soft)] text-[#7899D4]'
                  : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]',
              )}
            >
              <Trash2Icon className="size-3" /> Trash
            </button>
          </div>

          {folders.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => {
                onViewChange('all');
                onFolderChange(activeFolder === folder ? '' : folder);
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-[9px] border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150',
                activeFolder === folder
                  ? 'border-[#7272AB]/50 bg-[var(--accent-soft)] text-[var(--ws-text)]'
                  : 'border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] text-[var(--ws-text-secondary)] hover:border-[var(--ws-border-strong)]',
              )}
            >
              <FolderIcon className="size-3" />
              {folder}
            </button>
          ))}

          <span
            className={cn(
              'rounded-[9px] border px-2.5 py-1 text-[11px] font-medium',
              atLimit
                ? 'border-[#7899D4]/50 bg-[var(--accent-secondary-soft)] text-[#7899D4]'
                : 'border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] text-[var(--ws-text-muted)]',
            )}
          >
            Free · {monthlyCreatedCount} / {FREE_PLAN_MONTHLY_LIMIT} docs this month
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ThemedSelect
            ariaLabel="Sort documents"
            value={sortBy}
            onValueChange={(v) => setSortBy(v as SortOption)}
            className="w-[138px]"
            options={[
              { value: 'updated', label: 'Last updated' },
              { value: 'created', label: 'Date created' },
              { value: 'title-asc', label: 'Name (A–Z)' },
              { value: 'title-desc', label: 'Name (Z–A)' },
            ]}
          />

          <div className="flex items-center rounded-[10px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] p-0.5">
            <button
              type="button"
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={cn(
                'rounded-[8px] p-1 transition-colors duration-150',
                viewMode === 'list' ? 'bg-[#7272AB] text-[#FCFCFC]' : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]',
              )}
            >
              <ListIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded-[8px] p-1 transition-colors duration-150',
                viewMode === 'grid' ? 'bg-[#7272AB] text-[#FCFCFC]' : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]',
              )}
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
                <TableHead>Expires</TableHead>
                <TableHead className="hidden md:table-cell">Updated</TableHead>
                <TableHead className="text-right">&nbsp;</TableHead>
              </TableRow>
            </TableHeader>

            {sortedDocuments.length === 0 ? (
              <TableBody>
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    {activeView === 'trash'
                      ? 'Trash is empty.'
                      : activeView === 'starred'
                        ? 'No starred documents yet.'
                        : 'No documents found.'}
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : (
              <TableBody>
                {sortedDocuments.map((document) => (
                  <DocumentRow key={document.id} document={document} onChanged={onChanged} isTrashedView={activeView === 'trash'} />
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
        <div className="rounded-[16px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] py-12 text-center text-sm text-[var(--ws-text-muted)]">
          No documents found.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {sortedDocuments.map((doc) => (
              <div
                key={doc.id}
                onClick={() => activeView !== 'trash' && router.push(getDocumentPath(doc))}
                className="group flex cursor-pointer flex-col justify-between rounded-[16px] border border-[var(--ws-border)] bg-[var(--ws-surface)] p-4 shadow-sm transition-colors duration-150 hover:border-[#7272AB]/60 hover:bg-[var(--ws-surface-subtle)]"
              >
                <div className="mb-4 flex items-center justify-between">
                  {doc.kind === 'json' ? (
                    <FileJsonIcon className="size-7 text-[#7899D4]" />
                  ) : doc.kind === 'markdown' ? (
                    <FileTextIcon className="size-7 text-[var(--ws-text-secondary)]" />
                  ) : doc.kind === 'code' ? (
                    <FileCode2Icon className="size-7 text-[#7272AB]" />
                  ) : (
                    <SiGoogledocs className="size-7 fill-[var(--ws-text-secondary)]" />
                  )}

                  <DocumentMenu
                    documentId={doc.id}
                    title={doc.title}
                    isStarred={doc.isStarred}
                    folder={doc.folder}
                    isTrashed={activeView === 'trash'}
                    onNewTab={() => window.open(getDocumentPath(doc), '_blank', 'noopener,noreferrer')}
                    onChanged={onChanged}
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="truncate text-sm font-semibold text-[var(--ws-text)]">{doc.title}</p>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs text-[var(--ws-text-muted)]">{format(new Date(doc.updatedAt), 'MMM dd, yyyy')}</span>
                    <ExpiryBadge createdAt={doc.createdAt} expiresAt={doc.expiresAt} />
                  </div>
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
