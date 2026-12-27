import { ExternalLinkIcon, FilePenIcon, MoreVerticalIcon, Trash2Icon } from 'lucide-react';

import { RemoveDialog } from '@/components/remove-dialog';
import { RenameDialog } from '@/components/rename-dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface DocumentMenuProps {
  documentId: string;
  title: string;
  onNewTab: () => void;
  onChanged: () => void;
}

export const DocumentMenu = ({ documentId, title, onNewTab, onChanged }: DocumentMenuProps) => {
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
