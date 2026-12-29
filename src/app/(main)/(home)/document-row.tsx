import { format } from 'date-fns';
import { ClockIcon, FileCode2Icon, FileJsonIcon, FileTextIcon, FolderIcon, HardDriveIcon, StarIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SiGoogledocs } from 'react-icons/si';
import { toast } from 'sonner';

import { TableCell, TableRow } from '@/components/ui/table';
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

export const ExpiryBadge = ({ createdAt, expiresAt }: { createdAt: number; expiresAt?: number | null }) => {
  const expiry = getExpiryInfo(createdAt, expiresAt);
  if (!expiry) return null;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-[8px] border px-2 py-0.5 text-[10.5px] font-medium',
        expiry.tone === 'neutral' && 'border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] text-[var(--ws-text-secondary)]',
        expiry.tone === 'warning' && 'border-[#7899D4]/40 bg-[var(--accent-secondary-soft)] text-[#7899D4]',
        (expiry.tone === 'urgent' || expiry.tone === 'expired') && 'border-[#7899D4]/70 bg-[var(--accent-secondary-soft)] text-[#7899D4]',
      )}
    >
      <ClockIcon className="size-3" />
      {expiry.label}
    </span>
  );
};

const KindBadge = ({ kind, language }: { kind?: DocumentSummary['kind']; language?: string }) => {
  if (kind === 'json') {
    return (
      <span className="ml-2 rounded-[7px] border border-[#7899D4]/40 bg-[var(--accent-secondary-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#7899D4]">
        JSON
      </span>
    );
  }
  if (kind === 'markdown') {
    return (
      <span className="ml-2 rounded-[7px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--ws-text-secondary)]">
        MD
      </span>
    );
  }
  if (kind === 'code') {
    return (
      <span className="ml-2 rounded-[7px] border border-[#7272AB]/40 bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--ws-text)]">
        {language || 'CODE'}
      </span>
    );
  }
  return null;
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

  return (
    <TableRow onClick={onRowClick} className={cn(!isTrashedView && 'cursor-pointer')}>
      <TableCell className="w-[38px] pr-1 sm:w-[50px] sm:pr-2">
        {document.kind === 'json' ? (
          <FileJsonIcon className="size-5 text-[#7899D4]" />
        ) : document.kind === 'markdown' ? (
          <FileTextIcon className="size-5 text-[var(--ws-text-secondary)]" />
        ) : document.kind === 'code' ? (
          <FileCode2Icon className="size-5 text-[#7272AB]" />
        ) : (
          <SiGoogledocs className="size-5 fill-[var(--ws-text-secondary)]" />
        )}
      </TableCell>

      <TableCell className="min-w-[140px] font-medium text-[var(--ws-text)] md:w-[40%]">
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {!isTrashedView && (
            <button
              type="button"
              aria-label="Toggle star"
              onClick={(e) => void onStarClick(e)}
              className="text-[var(--ws-text-muted)] transition-colors duration-150 hover:text-[#7899D4]"
            >
              <StarIcon className={cn('size-3.5', document.isStarred && 'fill-[#7899D4] text-[#7899D4]')} />
            </button>
          )}
          <span>{document.title}</span>
          <KindBadge kind={document.kind} language={document.language} />
          {document.folder && (
            <span className="inline-flex items-center gap-1 rounded-[7px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ws-text-secondary)]">
              <FolderIcon className="size-2.5" />
              {document.folder}
            </span>
          )}
        </span>
      </TableCell>

      <TableCell className="hidden text-muted-foreground md:table-cell">
        <div className="flex items-center gap-2">
          <HardDriveIcon className="size-4" />
          Cloud
        </div>
      </TableCell>

      <TableCell>
        <ExpiryBadge createdAt={document.createdAt} expiresAt={document.expiresAt} />
      </TableCell>

      <TableCell className="hidden text-muted-foreground md:table-cell">{format(new Date(document.updatedAt), 'MMM dd, yyyy')}</TableCell>

      <TableCell className="text-right">
        <DocumentMenu
          documentId={document.id}
          title={document.title}
          isStarred={document.isStarred}
          folder={document.folder}
          isTrashed={isTrashedView || Boolean(document.deletedAt)}
          onNewTab={onNewTabClick}
          onChanged={onChanged}
        />
      </TableCell>
    </TableRow>
  );
};
