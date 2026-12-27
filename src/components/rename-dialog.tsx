'use client';

import { type PropsWithChildren, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { updateDocument } from '@/lib/documents-api';

interface RenameDialogProps {
  documentId: string;
  initialTitle: string;
  onRenamed?: (newTitle: string) => void;
}

export const RenameDialog = ({ documentId, initialTitle, onRenamed, children }: PropsWithChildren<RenameDialogProps>) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) setTitle(initialTitle);
  }, [open, initialTitle]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    setIsUpdating(true);

    updateDocument(documentId, { title: trimmed })
      .then((updated) => {
        onRenamed?.(updated.title);
        setOpen(false);
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : 'Something went wrong!');
      })
      .finally(() => setIsUpdating(false));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent onClick={(e) => e.stopPropagation()}>
        <form onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>Rename document</DialogTitle>

            <DialogDescription>Enter a new name for this document.</DialogDescription>
          </DialogHeader>

          <div className="my-4">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled Document"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isUpdating} onClick={(e) => e.stopPropagation()}>
                Cancel
              </Button>
            </DialogClose>

            <Button type="submit" disabled={isUpdating || !title.trim()} onClick={(e) => e.stopPropagation()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
