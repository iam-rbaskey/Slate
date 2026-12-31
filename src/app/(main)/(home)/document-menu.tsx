import { CopyIcon, ExternalLinkIcon, FilePenIcon, FolderIcon, MoreHorizontalIcon, RotateCcwIcon, StarIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';

import { RemoveDialog } from '@/components/remove-dialog';
import { RenameDialog } from '@/components/rename-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { createDocument, deleteDocument, restoreTrashedDocument, updateDocument } from '@/lib/documents-api';

interface DocumentMenuProps {
  documentId: string;
  title: string;
  isStarred?: boolean;
  folder?: string | null;
  isTrashed?: boolean;
  onNewTab: () => void;
  onChanged: () => void;
}

export const DocumentMenu = ({ documentId, title, isStarred, folder, isTrashed, onNewTab, onChanged }: DocumentMenuProps) => {
  const handleDuplicate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Failed to read document.');
      const doc = (await response.json()) as {
        title: string;
        content: string;
        kind?: 'doc' | 'markdown' | 'json' | 'code';
        language?: string;
      };
      await createDocument({
        title: `Copy of ${doc.title}`,
        initialContent: doc.content,
        kind: doc.kind,
        language: doc.language,
      });
      toast.success('Document duplicated.');
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to duplicate.');
    }
  };

  const handleToggleStar = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await updateDocument(documentId, { isStarred: !isStarred });
      toast.success(!isStarred ? 'Added to Starred.' : 'Removed from Starred.');
      onChanged();
    } catch {
      toast.error('Failed to update star status.');
    }
  };

  const handleMoveFolder = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = window.prompt('Move to folder (leave empty to remove from folder):', folder ?? '');
    if (next === null) return;
    try {
      await updateDocument(documentId, { folder: next.trim() || null });
      toast.success(next.trim() ? `Moved to "${next.trim()}".` : 'Removed from folder.');
      onChanged();
    } catch {
      toast.error('Failed to move document.');
    }
  };

  const handleRestore = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await restoreTrashedDocument(documentId);
      toast.success('Document restored from Trash.');
      onChanged();
    } catch {
      toast.error('Failed to restore document.');
    }
  };

  const handlePermanentDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Permanently delete "${title}"? This cannot be undone.`)) return;
    try {
      await deleteDocument(documentId, true);
      toast.success('Document permanently deleted.');
      onChanged();
    } catch {
      toast.error('Failed to delete permanently.');
    }
  };

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          onClick={(e) => e.stopPropagation()}
          variant="ghost"
          size="icon"
          aria-label="Document options"
          className="size-8 rounded-[9px] text-[var(--ws-text-muted)] hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]"
        >
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent>
        {isTrashed ? (
          <>
            <DropdownMenuItem onClick={(e) => void handleRestore(e)}>
              <RotateCcwIcon className="size-4" /> Restore from Trash
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => void handlePermanentDelete(e)} className="text-[#7899D4] focus:text-[#FCFCFC]">
              <Trash2Icon className="size-4" /> Delete permanently
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <RenameDialog documentId={documentId} initialTitle={title} onRenamed={onChanged}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()}>
                <FilePenIcon className="size-4" /> Rename
              </DropdownMenuItem>
            </RenameDialog>

            <DropdownMenuItem onClick={(e) => void handleToggleStar(e)}>
              <StarIcon className="size-4" /> {isStarred ? 'Remove star' : 'Add to Starred'}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={(e) => void handleMoveFolder(e)}>
              <FolderIcon className="size-4" /> Move to folder...
            </DropdownMenuItem>

            <DropdownMenuItem onClick={(e) => void handleDuplicate(e)}>
              <CopyIcon className="size-4" /> Make a copy
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                onNewTab();
              }}
            >
              <ExternalLinkIcon className="size-4" /> Open in a new tab
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <RemoveDialog documentId={documentId} onRemoved={onChanged}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()}>
                <Trash2Icon className="size-4" /> Move to Trash
              </DropdownMenuItem>
            </RemoveDialog>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
