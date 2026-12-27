'use client';

import { format, formatDistanceToNow } from 'date-fns';
import { CheckIcon, CopyIcon, GitCommitHorizontalIcon, HistoryIcon, Loader2Icon, RotateCcwIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { DiffStatBar, DiffViewer } from '@/components/diff-viewer';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatUnifiedDiff } from '@/lib/diff';
import { getVersionDiff, restoreVersion } from '@/lib/documents-api';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import type { DiffMode, VersionDiffResponse } from '@/types/document';

import { useDocument } from './document-context';

export const VersionHistoryDialog = () => {
  const { document: doc, versions, uncommitted, isHistoryOpen, setIsHistoryOpen, refreshVersions, applyRestoredState } = useDocument();

  const [fromId, setFromId] = useState<string>('empty');
  const [toId, setToId] = useState<string>('working');
  const [mode, setMode] = useState<DiffMode>('text');
  const [diff, setDiff] = useState<VersionDiffResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [copiedDiff, setCopiedDiff] = useState(false);

  // Refresh version list and pick sensible default comparison on open.
  useEffect(() => {
    if (!isHistoryOpen) return;
    void refreshVersions();
  }, [isHistoryOpen, refreshVersions]);

  useEffect(() => {
    if (!isHistoryOpen || versions.length === 0) return;

    if (uncommitted?.hasChanges) {
      setFromId(versions[0].id);
      setToId('working');
    } else {
      setToId(versions[0].id);
      setFromId(versions[0].parentId ?? 'empty');
    }
  }, [isHistoryOpen, versions.length, uncommitted?.hasChanges]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isHistoryOpen) return;

    let cancelled = false;
    setIsLoading(true);

    const editor = useEditorStore.getState().editor;
    const workingContent = editor ? editor.getHTML() : doc.content;
    const workingJson = editor ? JSON.stringify(editor.getJSON(), null, 2) : '';

    getVersionDiff(doc.id, {
      from: fromId,
      to: toId,
      mode,
      workingTitle: doc.title,
      workingContent,
      workingJson,
    })
      .then((response) => {
        if (!cancelled) setDiff(response);
      })
      .catch((error) => {
        if (!cancelled) {
          setDiff(null);
          toast.error(error instanceof Error ? error.message : 'Failed to load diff.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isHistoryOpen, doc.id, doc.title, doc.content, fromId, toId, mode]);

  const handleSelectCommit = (versionId: string, parentId: string | null) => {
    setFromId(parentId ?? 'empty');
    setToId(versionId);
  };

  const handleSelectWorking = () => {
    if (versions.length > 0) {
      setFromId(versions[0].id);
    } else {
      setFromId('empty');
    }
    setToId('working');
  };

  const handleCopyDiff = async () => {
    if (!diff) return;
    const oldLabel = diff.from.id === 'empty' ? 'empty' : `v${diff.from.versionNumber}`;
    const newLabel = diff.to.id === 'working' ? 'working' : `v${diff.to.versionNumber}`;
    try {
      await navigator.clipboard.writeText(formatUnifiedDiff(diff.lines, oldLabel, newLabel));
      setCopiedDiff(true);
      setTimeout(() => setCopiedDiff(false), 1500);
    } catch {
      toast.error('Failed to copy diff.');
    }
  };

  const selectedVersion = toId !== 'working' ? (versions.find((v) => v.id === toId) ?? null) : null;

  const handleRestore = async () => {
    if (!selectedVersion) return;
    setIsRestoring(true);
    try {
      const response = await restoreVersion(doc.id, selectedVersion.id);
      applyRestoredState(response.document, response.versions, response.uncommitted);
      setToId(response.version.id);
      setFromId(response.version.parentId ?? 'empty');
      toast.success(`Restored v${selectedVersion.versionNumber} (saved as v${response.version.versionNumber}).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to restore version.');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <DialogContent className="flex h-[84vh] max-w-6xl flex-col gap-3 p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HistoryIcon className="size-5 text-indigo-600" />
            Version History
            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {versions.length} {versions.length === 1 ? 'commit' : 'commits'}
            </span>
          </DialogTitle>
          <DialogDescription>Inspect insertions (+) and deletions (-) across commits or restore any previous version.</DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[300px_1fr]">
          {/* Commit Timeline */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-md border bg-slate-50/70">
            <div className="border-b bg-slate-100/80 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Commits</div>

            <div className="flex-1 overflow-y-auto p-2">
              {uncommitted?.hasChanges && (
                <button
                  type="button"
                  onClick={handleSelectWorking}
                  className={cn(
                    'mb-2 flex w-full flex-col gap-1 rounded-md border p-2.5 text-left transition',
                    toId === 'working'
                      ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-200'
                      : 'border-dashed border-amber-300 bg-amber-50/60 hover:bg-amber-50',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-800">Working copy (uncommitted)</span>
                    <DiffStatBar additions={uncommitted.additions} deletions={uncommitted.deletions} />
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-medium text-emerald-700">+{uncommitted.additions}</span>
                    <span className="font-medium text-rose-700">-{uncommitted.deletions}</span>
                  </div>
                </button>
              )}

              <div className="flex flex-col gap-1.5">
                {versions.map((version) => {
                  const isSelected = toId === version.id;
                  return (
                    <button
                      key={version.id}
                      type="button"
                      onClick={() => handleSelectCommit(version.id, version.parentId)}
                      className={cn(
                        'flex w-full flex-col gap-1 rounded-md border p-2.5 text-left transition',
                        isSelected ? 'border-indigo-500 bg-white shadow-sm ring-1 ring-indigo-200' : 'border-transparent hover:bg-white',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
                          <GitCommitHorizontalIcon className="size-3.5 text-indigo-600" />v{version.versionNumber}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{version.id.slice(0, 7)}</span>
                      </div>

                      <p className="line-clamp-2 text-xs font-medium text-slate-800">{version.message}</p>

                      <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                        <span className="text-muted-foreground" title={format(new Date(version.createdAt), 'PPpp')}>
                          {formatDistanceToNow(new Date(version.createdAt), { addSuffix: true })}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <span className="font-medium text-emerald-700">+{version.additions}</span>
                          <span className="font-medium text-rose-700">-{version.deletions}</span>
                          <DiffStatBar additions={version.additions} deletions={version.deletions} />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Diff Pane */}
          <div className="flex min-h-0 flex-col gap-2.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-slate-50 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Base</span>
                  <select
                    aria-label="Base version"
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    className="rounded border bg-white px-2 py-1 text-xs font-medium"
                  >
                    <option value="empty">Empty</option>
                    {versions.map((v) => (
                      <option key={v.id} value={v.id}>
                        v{v.versionNumber} — {v.message.slice(0, 24)}
                      </option>
                    ))}
                  </select>
                </label>

                <span className="text-muted-foreground">→</span>

                <label className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">Compare</span>
                  <select
                    aria-label="Compare version"
                    value={toId}
                    onChange={(e) => setToId(e.target.value)}
                    className="rounded border bg-white px-2 py-1 text-xs font-medium"
                  >
                    <option value="working">Working copy</option>
                    {versions.map((v) => (
                      <option key={v.id} value={v.id}>
                        v{v.versionNumber} — {v.message.slice(0, 24)}
                      </option>
                    ))}
                  </select>
                </label>

                {diff && (
                  <span className="ml-1 inline-flex items-center gap-1.5 font-mono">
                    <span className="font-semibold text-emerald-700">+{diff.additions}</span>
                    <span className="font-semibold text-rose-700">-{diff.deletions}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-md border bg-white p-0.5">
                  {(['text', 'json', 'html'] as DiffMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={cn(
                        'rounded px-2 py-0.5 text-xs font-medium uppercase transition',
                        mode === m ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <Button type="button" variant="outline" size="sm" onClick={() => void handleCopyDiff()} disabled={!diff}>
                  {copiedDiff ? <CheckIcon className="size-3.5 text-emerald-600" /> : <CopyIcon className="size-3.5" />}
                  {copiedDiff ? 'Copied' : 'Copy Diff'}
                </Button>

                {selectedVersion && (
                  <Button type="button" size="sm" onClick={() => void handleRestore()} disabled={isRestoring}>
                    {isRestoring ? <Loader2Icon className="size-3.5 animate-spin" /> : <RotateCcwIcon className="size-3.5" />}
                    Restore v{selectedVersion.versionNumber}
                  </Button>
                )}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              {isLoading ? (
                <div className="flex h-full items-center justify-center rounded-md border bg-white">
                  <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
                </div>
              ) : diff ? (
                <DiffViewer lines={diff.lines} additions={diff.additions} deletions={diff.deletions} className="h-full" />
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
