import { CopyIcon, ExternalLinkIcon, FilePenIcon, MoreVerticalIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';

import { RemoveDialog } from '@/components/remove-dialog';
import { RenameDialog } from '@/components/rename-dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { createDocument } from '@/lib/documents-api';

interface DocumentMenuProps {
  documentId: string;
  title: string;
  onNewTab: () => void;
  onChanged: () => void;
}

export const DocumentMenu = ({ documentId, title, onNewTab, onChanged }: DocumentMenuProps) => {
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

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button onClick={(e) => e.stopPropagation()} variant="ghost" size="icon" aria-label="Document options" className="rounded-full">
          <MoreVerticalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent>
        <RenameDialog documentId={documentId} initialTitle={title} onRenamed={onChanged}>
          <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()}>
            <FilePenIcon className="size-4" />
            Rename
          </DropdownMenuItem>
        </RenameDialog>

        <DropdownMenuItem onClick={(e) => void handleDuplicate(e)}>
          <CopyIcon className="size-4" />
          Make a copy
        </DropdownMenuItem>

        <RemoveDialog documentId={documentId} onRemoved={onChanged}>
          <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()}>
            <Trash2Icon className="size-4" />
            Remove
          </DropdownMenuItem>
        </RemoveDialog>

        <DropdownMenuItem
          onClick={(e) => {
            e.stopPropagation();
            onNewTab();
          }}
        >
          <ExternalLinkIcon className="size-4" /> Open in a new tab
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
