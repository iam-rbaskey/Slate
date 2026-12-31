import { format } from 'date-fns';
import { FileCode2Icon, FileJsonIcon, FileTextIcon, StarIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { getDocumentPath } from '@/lib/document-url';
import { updateDocument } from '@/lib/documents-api';
import { getExpiryInfo } from '@/lib/plans';
import { cn } from '@/lib/utils';
import type { DocumentSummary } from '@/types/document';

import { DocumentMenu } from './document-menu';

interface DocumentRowProps {
  document: DocumentSummary;
  onChanged: () => void;
  isTrashedView?: boolean;
}

export const ExpiryLabel = ({ createdAt, expiresAt }: { createdAt: number; expiresAt?: number | null }) => {
  const expiry = getExpiryInfo(createdAt, expiresAt);
  if (!expiry) return <span className="text-[12.5px] text-[var(--ws-text-muted)]">—</span>;

  const isUrgent = expiry.tone === 'warning' || expiry.tone === 'urgent' || expiry.tone === 'expired';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] tabular-nums',
        isUrgent ? 'font-medium text-[#7899D4]' : 'text-[var(--ws-text-muted)]',
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 rounded-full', isUrgent ? 'bg-[#7899D4]' : 'bg-[var(--ws-text-muted)] opacity-45')}
      />
      {expiry.label}
    </span>
  );
};

export function getKindLabel(kind?: DocumentSummary['kind'], language?: string): string {
  if (kind === 'json') return 'JSON';
  if (kind === 'markdown') return 'MD';
  if (kind === 'code') return (language || 'CODE').toUpperCase();
  return 'DOC';
}

export const DocumentTypeIcon = ({ kind, className }: { kind?: DocumentSummary['kind']; className?: string }) => {
  if (kind === 'json') return <FileJsonIcon className={cn('size-[18px] text-[#7899D4]', className)} />;
  if (kind === 'code') return <FileCode2Icon className={cn('size-[18px] text-[#7272AB]', className)} />;
  return <FileTextIcon className={cn('size-[18px] text-[var(--ws-text-muted)]', className)} />;
};

export const DocumentRow = ({ document, onChanged, isTrashedView }: DocumentRowProps) => {
  const router = useRouter();

  const onNewTabClick = () => {
    window.open(getDocumentPath(document), '_blank', 'noopener,noreferrer');
  };

  const onRowClick = () => {
    if (isTrashedView) return;
    router.push(getDocumentPath(document));
  };

  const onStarClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await updateDocument(document.id, { isStarred: !document.isStarred });
      onChanged();
    } catch {
      toast.error('Could not update star.');
    }
  };

  const kindLabel = getKindLabel(document.kind, document.language);

  return (
    <div
      role={isTrashedView ? undefined : 'button'}
      tabIndex={isTrashedView ? undefined : 0}
      onClick={onRowClick}
      onKeyDown={(e) => {
        if (!isTrashedView && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onRowClick();
        }
      }}
      className={cn(
        'group grid min-h-[58px] grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-3.5 border-b border-[var(--ws-border)] px-2 py-2.5 transition-colors duration-150 sm:grid-cols-[24px_minmax(0,1fr)_32px_118px_108px_36px] sm:gap-x-4 sm:px-3',
        !isTrashedView && 'cursor-pointer hover:bg-[var(--ws-surface-subtle)]',
      )}
    >
      <div className="flex items-center justify-center">
        <DocumentTypeIcon kind={document.kind} />
      </div>

      <div className="min-w-0">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-[14px] font-medium text-[var(--ws-text)]">{document.title}</span>
          {kindLabel !== 'DOC' && (
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.07em] text-[var(--ws-text-muted)]">{kindLabel}</span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--ws-text-muted)] sm:hidden">
          <span className="tabular-nums">{format(new Date(document.updatedAt), 'MMM dd, yyyy')}</span>
          {document.folder && <span>· {document.folder}</span>}
        </div>
        {document.folder && <p className="mt-0.5 hidden truncate text-[12px] text-[var(--ws-text-muted)] sm:block">{document.folder}</p>}
      </div>

      <div className="hidden items-center justify-center sm:flex">
        {!isTrashedView && (
          <button
            type="button"
            aria-label={document.isStarred ? 'Remove star' : 'Add star'}
            onClick={(e) => void onStarClick(e)}
            className={cn(
              'rounded-[7px] p-1 text-[var(--ws-text-muted)] transition-all duration-150 hover:text-[#7899D4]',
              document.isStarred ? 'opacity-100' : 'opacity-0 focus-visible:opacity-100 group-hover:opacity-100',
            )}
          >
            <StarIcon className={cn('size-3.5', document.isStarred && 'fill-[#7899D4] text-[#7899D4]')} />
          </button>
        )}
      </div>

      <div className="hidden sm:block">
        <ExpiryLabel createdAt={document.createdAt} expiresAt={document.expiresAt} />
      </div>

      <div className="hidden text-[12.5px] tabular-nums text-[var(--ws-text-muted)] sm:block">
        {format(new Date(document.updatedAt), 'MMM dd, yyyy')}
      </div>

      <div className="flex items-center justify-end gap-1">
        {!isTrashedView && document.isStarred && (
          <StarIcon aria-hidden="true" className="size-3.5 fill-[#7899D4] text-[#7899D4] sm:hidden" />
        )}
        <DocumentMenu
          documentId={document.id}
          title={document.title}
          isStarred={document.isStarred}
          folder={document.folder}
          isTrashed={isTrashedView || Boolean(document.deletedAt)}
          onNewTab={onNewTabClick}
          onChanged={onChanged}
        />
      </div>
    </div>
  );
};
