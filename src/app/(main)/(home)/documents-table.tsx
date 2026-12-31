import { format } from 'date-fns';
import { LayoutGridIcon, ListIcon, StarIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { FullscreenLoader } from '@/components/fullscreen-loader';
import { ThemedSelect } from '@/components/ui/themed-select';
import { getDocumentPath } from '@/lib/document-url';
import { updateDocument } from '@/lib/documents-api';
import { cn } from '@/lib/utils';
import type { DocumentPreviewBlock, DocumentSummary } from '@/types/document';

import { DocumentMenu } from './document-menu';
import { DocumentRow, DocumentTypeIcon, ExpiryLabel, getKindLabel } from './document-row';

export type DocumentsTableStatus = 'loading' | 'loadingMore' | 'canLoadMore' | 'exhausted';
export type WorkspaceView = 'all' | 'starred' | 'trash';
type SortOption = 'updated' | 'title-asc' | 'title-desc' | 'created';

interface DocumentsTableProps {
  documents: DocumentSummary[];
  loadMore: () => void;
  status: DocumentsTableStatus;
  onChanged: () => void;
  activeView: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  activeFolder: string;
  onFolderChange: (folder: string) => void;
}

const DocumentThumbnail = ({ preview, kind }: { preview?: DocumentPreviewBlock[]; kind?: DocumentSummary['kind'] }) => {
  if (!preview || preview.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <span className="text-[11px] text-[var(--ws-text-muted)] opacity-70">Empty document</span>
      </div>
    );
  }

  return (
    <div
      className="flex h-full flex-col gap-1 overflow-hidden text-left"
      style={{
        maskImage: 'linear-gradient(to bottom, #000 72%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, #000 72%, transparent 100%)',
      }}
    >
      {preview.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <p key={idx} className="line-clamp-1 text-[10px] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--ws-text)]">
              {block.text}
            </p>
          );
        }
        if (block.type === 'code' || kind === 'json' || kind === 'code') {
          return (
            <pre
              key={idx}
              className="line-clamp-5 overflow-hidden whitespace-pre-wrap break-words rounded-[5px] bg-[#2F2F2F]/[0.06] px-2 py-1.5 font-mono text-[8px] leading-[1.45] text-[var(--ws-text-secondary)] dark:bg-[#000000]/35"
            >
              {block.text}
            </pre>
          );
        }
        if (block.type === 'quote') {
          return (
            <p
              key={idx}
              className="line-clamp-2 border-l-2 border-[#7272AB]/50 pl-2 text-[8.5px] italic leading-[1.4] text-[var(--ws-text-muted)]"
            >
              {block.text}
            </p>
          );
        }
        if (block.type === 'list') {
          return (
            <p key={idx} className="line-clamp-1 flex items-baseline gap-1.5 text-[8.5px] leading-[1.35] text-[var(--ws-text-secondary)]">
              <span aria-hidden="true" className="size-1 shrink-0 translate-y-[-1px] rounded-full bg-[#7272AB]/70" />
              <span className="truncate">{block.text}</span>
            </p>
          );
        }
        if (block.type === 'table') {
          return (
            <p
              key={idx}
              className="line-clamp-1 rounded-[4px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] px-1.5 py-0.5 font-mono text-[7.5px] text-[var(--ws-text-muted)]"
            >
              {block.text}
            </p>
          );
        }
        return (
          <p key={idx} className="line-clamp-3 text-[8.5px] leading-[1.45] text-[var(--ws-text-secondary)]">
            {block.text}
          </p>
        );
      })}
    </div>
  );
};

export const DocumentsTable = ({
  documents,
  loadMore,
  status,
  onChanged,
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

  const handleToggleStar = async (e: React.MouseEvent, doc: DocumentSummary) => {
    e.stopPropagation();
    try {
      await updateDocument(doc.id, { isStarred: !doc.isStarred });
      onChanged();
    } catch {
      toast.error('Could not update star.');
    }
  };

  const sectionLabel = activeFolder ? activeFolder : activeView === 'starred' ? 'Starred' : activeView === 'trash' ? 'Trash' : 'Recent';

  const emptyMessage =
    activeView === 'trash'
      ? 'Trash is empty.'
      : activeView === 'starred'
        ? 'No starred documents yet.'
        : 'No documents yet. Create one from the rail or choose a template above.';

  return (
    <section aria-label="Documents list" className="flex flex-col">
      {/* Toolbar header with single crisp bottom hairline */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ws-border)] pb-3">
        <div className="flex items-center gap-3">
          <h2 className="hidden text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--ws-text-muted)] md:block">
            {sectionLabel}
            {status !== 'loading' && <span className="ml-2 font-mono font-normal tabular-nums">{sortedDocuments.length}</span>}
          </h2>

          {/* Compact view switch visible on mobile where left rail lives inside drawer */}
          <div className="flex items-center gap-3 text-[13px] font-medium md:hidden">
            {(['all', 'starred', 'trash'] as WorkspaceView[]).map((view) => {
              const active = activeView === view && !activeFolder;
              return (
                <button
                  key={view}
                  type="button"
                  onClick={() => {
                    onViewChange(view);
                    onFolderChange('');
                  }}
                  className={cn(
                    'border-b-2 pb-0.5 capitalize transition-colors',
                    active ? 'border-[#7272AB] text-[var(--ws-text)]' : 'border-transparent text-[var(--ws-text-muted)]',
                  )}
                >
                  {view}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemedSelect
            ariaLabel="Sort documents"
            value={sortBy}
            onValueChange={(v) => setSortBy(v as SortOption)}
            className="h-8 w-[134px] rounded-[9px] border border-[var(--ws-border)] bg-transparent px-2.5 text-[12.5px] font-medium hover:bg-[var(--ws-surface-subtle)]"
            options={[
              { value: 'updated', label: 'Last updated' },
              { value: 'created', label: 'Date created' },
              { value: 'title-asc', label: 'Name (A–Z)' },
              { value: 'title-desc', label: 'Name (Z–A)' },
            ]}
          />

          <div className="flex h-8 items-center rounded-[9px] border border-[var(--ws-border)] p-0.5">
            <button
              type="button"
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={cn(
                'flex h-full items-center justify-center rounded-[6px] px-2 transition-colors duration-150',
                viewMode === 'list' ? 'bg-[var(--accent-soft)] text-[#7272AB]' : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]',
              )}
            >
              <ListIcon className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={cn(
                'flex h-full items-center justify-center rounded-[6px] px-2 transition-colors duration-150',
                viewMode === 'grid' ? 'bg-[var(--accent-soft)] text-[#7272AB]' : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]',
              )}
            >
              <LayoutGridIcon className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {status === 'loading' ? (
        <FullscreenLoader className="h-40 min-h-0" />
      ) : sortedDocuments.length === 0 ? (
        <div className="py-16 text-center text-[13.5px] text-[var(--ws-text-muted)]">{emptyMessage}</div>
      ) : viewMode === 'list' ? (
        <div>
          {/* Subtle aligned column header on desktop */}
          <div className="hidden grid-cols-[24px_minmax(0,1fr)_32px_118px_108px_36px] items-center gap-x-4 border-b border-[var(--ws-border)] px-3 py-2 text-[10.5px] font-medium uppercase tracking-[0.07em] text-[var(--ws-text-muted)] sm:grid">
            <span />
            <span>Title</span>
            <span />
            <span>Retention</span>
            <span>Updated</span>
            <span />
          </div>

          <div>
            {sortedDocuments.map((document) => (
              <DocumentRow key={document.id} document={document} onChanged={onChanged} isTrashedView={activeView === 'trash'} />
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {sortedDocuments.map((doc) => {
            const kindLabel = getKindLabel(doc.kind, doc.language);
            return (
              <div
                key={doc.id}
                role={activeView === 'trash' ? undefined : 'button'}
                tabIndex={activeView === 'trash' ? undefined : 0}
                onClick={() => activeView !== 'trash' && router.push(getDocumentPath(doc))}
                onKeyDown={(e) => {
                  if (activeView !== 'trash' && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    router.push(getDocumentPath(doc));
                  }
                }}
                className={cn(
                  'bg-[var(--ws-surface)]/70 group flex flex-col overflow-hidden rounded-[13px] border border-[var(--ws-border)] transition-all duration-150',
                  activeView !== 'trash' && 'cursor-pointer hover:-translate-y-0.5 hover:border-[#7272AB]/55 hover:shadow-md',
                )}
              >
                {/* Miniature real-content paper sheet overview thumbnail */}
                <div className="relative h-36 overflow-hidden border-b border-[var(--ws-border)] bg-[#FCFCFC] px-4 pb-2 pt-3 dark:bg-[#2F2F2F]/40">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <DocumentTypeIcon kind={doc.kind} className="size-3.5" />
                      {kindLabel !== 'DOC' && (
                        <span className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-[var(--ws-text-muted)]">{kindLabel}</span>
                      )}
                    </div>
                    {activeView !== 'trash' && (
                      <button
                        type="button"
                        aria-label={doc.isStarred ? 'Remove star' : 'Add star'}
                        onClick={(e) => void handleToggleStar(e, doc)}
                        className={cn(
                          'rounded-[6px] p-0.5 text-[var(--ws-text-muted)] transition-opacity hover:text-[#7899D4]',
                          doc.isStarred ? 'opacity-100' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100',
                        )}
                      >
                        <StarIcon className={cn('size-3.5', doc.isStarred && 'fill-[#7899D4] text-[#7899D4]')} />
                      </button>
                    )}
                  </div>

                  <div className="h-[calc(100%-22px)]">
                    <DocumentThumbnail preview={doc.preview} kind={doc.kind} />
                  </div>
                </div>

                {/* Clean metadata footer */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-[var(--ws-text)]">{doc.title}</p>
                      {doc.folder && <p className="mt-0.5 truncate text-[12px] text-[var(--ws-text-muted)]">{doc.folder}</p>}
                    </div>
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

                  <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--ws-text-muted)]">
                    <span className="tabular-nums">{format(new Date(doc.updatedAt), 'MMM dd, yyyy')}</span>
                    <ExpiryLabel createdAt={doc.createdAt} expiresAt={doc.expiresAt} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {sortedDocuments.length > 0 && status !== 'loading' && (
        <div className="flex items-center justify-center pt-6">
          {status === 'exhausted' ? (
            <span className="text-[12px] text-[var(--ws-text-muted)]">End of list</span>
          ) : (
            <button
              type="button"
              onClick={loadMore}
              disabled={status !== 'canLoadMore'}
              className="h-9 rounded-[10px] border border-[var(--ws-border)] px-5 text-[12.5px] font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:border-[#7272AB]/55 hover:bg-[var(--ws-surface-subtle)] hover:text-[var(--ws-text)] disabled:opacity-55"
            >
              {status === 'loadingMore' ? 'Loading…' : 'Load more'}
            </button>
          )}
        </div>
      )}
    </section>
  );
};
