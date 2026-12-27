'use client';

import { GitCommitHorizontalIcon, Loader2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { DiffStatBar, DiffViewer } from '@/components/diff-viewer';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getVersionDiff } from '@/lib/documents-api';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import type { DiffMode, VersionDiffResponse } from '@/types/document';

import { useDocument } from './document-context';

export const CommitDialog = () => {
  const { document: doc, uncommitted, isCommitOpen, setIsCommitOpen, commitChanges } = useDocument();
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<DiffMode>('text');
  const [diff, setDiff] = useState<VersionDiffResponse | null>(null);
  const [isLoadingDiff, setIsLoadingDiff] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);

  useEffect(() => {
    if (!isCommitOpen) return;

    let cancelled = false;
    setIsLoadingDiff(true);

    const editor = useEditorStore.getState().editor;
    const workingContent = editor ? editor.getHTML() : doc.content;
    const workingJson = editor ? JSON.stringify(editor.getJSON(), null, 2) : '';
    const fromId = uncommitted?.latestVersion?.id ?? 'empty';

    getVersionDiff(doc.id, {
      from: fromId,
      to: 'working',
      mode,
      workingTitle: doc.title,
      workingContent,
      workingJson,
    })
      .then((response) => {
        if (!cancelled) setDiff(response);
      })
      .catch(() => {
        if (!cancelled) setDiff(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDiff(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isCommitOpen, doc.id, doc.title, doc.content, mode, uncommitted?.latestVersion?.id]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsCommitting(true);
    const ok = await commitChanges(message.trim());
    setIsCommitting(false);

    if (ok) {
      setMessage('');
      setIsCommitOpen(false);
    }
  };

  return (
    <Dialog open={isCommitOpen} onOpenChange={setIsCommitOpen}>
      <DialogContent className="flex max-h-[85vh] max-w-4xl flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitCommitHorizontalIcon className="size-5 text-indigo-600" />
            Commit Version
          </DialogTitle>
          <DialogDescription>Save a named snapshot of your document with tracked insertions (+) and deletions (-).</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Input
              autoFocus
              placeholder={`Describe your changes (e.g., "Update section 2")`}
              aria-label="Commit message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {diff && (
                  <>
                    <span className="font-medium text-emerald-700">+{diff.additions}</span>
                    <span className="font-medium text-rose-700">-{diff.deletions}</span>
                    <DiffStatBar additions={diff.additions} deletions={diff.deletions} />
                    {uncommitted?.latestVersion && (
                      <span className="text-muted-foreground">vs v{uncommitted.latestVersion.versionNumber}</span>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center rounded-md border bg-slate-50 p-0.5">
                {(['text', 'json', 'html'] as DiffMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium uppercase transition',
                      mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900',
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-auto">
            {isLoadingDiff ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : diff ? (
              <DiffViewer lines={diff.lines} additions={diff.additions} deletions={diff.deletions} className="max-h-[45vh]" />
            ) : (
              <div className="rounded-md border bg-slate-50 p-6 text-center text-sm text-muted-foreground">
                Unable to load diff preview.
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsCommitOpen(false)} disabled={isCommitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isCommitting}>
              {isCommitting && <Loader2Icon className="size-4 animate-spin" />}
              Commit Version
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
