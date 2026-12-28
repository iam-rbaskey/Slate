'use client';

import { BookmarkIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { type ContentSnippet, loadSnippets, saveSnippets } from '@/lib/snippets-store';
import { useEditorStore } from '@/store/use-editor-store';

interface SnippetsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SnippetsDialog = ({ open, onOpenChange }: SnippetsDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const [snippets, setSnippets] = useState<ContentSnippet[]>([]);
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (open) setSnippets(loadSnippets());
  }, [open]);

  const saveSelectionAsSnippet = () => {
    if (!editor || !title.trim()) {
      toast.error('Enter a snippet name.');
      return;
    }
    const { from, to, empty } = editor.state.selection;
    const html = empty ? editor.getHTML() : editor.state.doc.textBetween(from, to, '\n');
    const formatted = empty ? html : `<p>${html.replace(/\n+/g, '</p><p>')}</p>`;
    const next = [{ id: `snip-${Date.now()}`, title: title.trim(), html: formatted }, ...snippets];
    setSnippets(next);
    saveSnippets(next);
    setTitle('');
    toast.success('Snippet saved.');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookmarkIcon className="size-4 text-indigo-600" />
            Reusable Snippets
          </DialogTitle>
          <DialogDescription>Save recurring headers, disclaimers, or sign-offs and insert them into any document.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Name for selected text snippet..."
            className="h-8 text-xs"
          />
          <Button type="button" size="sm" onClick={saveSelectionAsSnippet}>
            <PlusIcon className="mr-1 size-3.5" /> Save
          </Button>
        </div>

        <ul className="max-h-72 space-y-2 overflow-y-auto text-xs">
          {snippets.map((snip) => (
            <li key={snip.id} className="flex items-center justify-between gap-2 rounded-md border bg-slate-50 p-2.5 dark:bg-slate-900">
              <span className="truncate font-medium">{snip.title}</span>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  className="h-7 px-2.5 text-[11px]"
                  onClick={() => {
                    editor?.chain().focus().insertContent(snip.html).run();
                    onOpenChange(false);
                  }}
                >
                  Insert
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7 text-rose-500"
                  onClick={() => {
                    const next = snippets.filter((s) => s.id !== snip.id);
                    setSnippets(next);
                    saveSnippets(next);
                  }}
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
};
