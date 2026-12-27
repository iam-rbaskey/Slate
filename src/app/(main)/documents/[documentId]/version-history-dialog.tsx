'use client';

import { format, formatDistanceToNow } from 'date-fns';
import { CheckIcon, CopyIcon, HistoryIcon, Loader2Icon, RotateCcwIcon } from 'lucide-react';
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
  const { document: doc, versions, isHistoryOpen, setIsHistoryOpen, applyRestoredState } = useDocument();

  const [fromId, setFromId] = useState<string>('empty');
  const [toId, setToId] = useState<string>('current');
  const [mode, setMode] = useState<DiffMode>('text');
  const [diff, setDiff] = useState<VersionDiffResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [copiedDiff, setCopiedDiff] = useState(false);

  // Select the latest saved version automatically when opening history.
  useEffect(() => {
    if (!isHistoryOpen || versions.length === 0) return;

    const latest = versions[0];
    setToId(latest.id);
    setFromId(latest.parentId ?? 'empty');
  }, [isHistoryOpen, versions]);

  useEffect(() => {
    if (!isHistoryOpen) return;

    let cancelled = false;
    setIsLoading(true);

    const editor = useEditorStore.getState().editor;
    const currentContent = editor ? editor.getHTML() : doc.content;

    getVersionDiff(doc.id, {
      from: fromId,
      to: toId,
      mode,
      currentTitle: doc.title,
      currentContent,
    })
      .then((response) => {
        if (!cancelled) setDiff(response);
      })
      .catch((error) => {
        if (!cancelled) {
          setDiff(null);
          toast.error(error instanceof Error ? error.message : 'Failed to load changes.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isHistoryOpen, doc.id, doc.title, doc.content, fromId, toId, mode]);

  const handleSelectVersion = (versionId: string, parentId: string | null) => {
    setFromId(parentId ?? 'empty');
    setToId(versionId);
  };

  const handleCopyDiff = async () => {
    if (!diff) return;
    const oldLabel = diff.from.id === 'empty' ? 'empty' : `v${diff.from.versionNumber}`;
    const newLabel = diff.to.id === 'current' ? 'current' : `v${diff.to.versionNumber}`;
    try {
      await navigator.clipboard.writeText(formatUnifiedDiff(diff.lines, oldLabel, newLabel));
      setCopiedDiff(true);
      setTimeout(() => setCopiedDiff(false), 1500);
    } catch {
      toast.error('Failed to copy changes.');
    }
  };

  const selectedVersion = toId !== 'current' ? (versions.find((v) => v.id === toId) ?? null) : null;

  const handleRestore = async () => {
    if (!selectedVersion) return;
    setIsRestoring(true);
    try {
      const response = await restoreVersion(doc.id, selectedVersion.id);
      applyRestoredState(response.document, response.versions);
      setToId(response.version.id);
      setFromId(response.version.parentId ?? 'empty');
      toast.success(`Restored version ${selectedVersion.versionNumber}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to restore version.');
    } finally {
      setIsRestoring(false);
    }
  };

  const isLatestSelected = selectedVersion && versions.length > 0 && selectedVersion.id === versions[0].id;

  return (
    <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <DialogContent className="flex h-[84vh] max-w-6xl flex-col gap-3 p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HistoryIcon className="size-5 text-indigo-600" />
            Version History
            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {versions.length} {versions.length === 1 ? 'version' : 'versions'}
            </span>
          </DialogTitle>
          <DialogDescription>
            Every edit and formatting change is saved automatically. Added lines appear in green (+) and removed lines in red (-).
          </DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[300px_1fr]">
          {/* Version Timeline */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-md border bg-slate-50/70">
            <div className="border-b bg-slate-100/80 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Saved Versions
            </div>

            <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-2">
              {versions.map((version, index) => {
                const isSelected = toId === version.id;
                return (
                  <button
                    key={version.id}
                    type="button"
                    onClick={() => handleSelectVersion(version.id, version.parentId)}
                    className={cn(
                      'flex w-full flex-col gap-1 rounded-md border p-2.5 text-left transition',
                      isSelected ? 'border-indigo-500 bg-white shadow-sm ring-1 ring-indigo-200' : 'border-transparent hover:bg-white',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        Version {version.versionNumber}
                        {index === 0 && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">Current</span>
                        )}
                      </span>
                      <span className="text-[11px] text-muted-foreground" title={format(new Date(version.createdAt), 'PPpp')}>
                        {format(new Date(version.createdAt), 'p')}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-xs font-medium text-slate-700">{version.message}</p>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                      <span className="text-muted-foreground">{formatDistanceToNow(new Date(version.createdAt), { addSuffix: true })}</span>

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

          {/* Changes Pane */}
          <div className="flex min-h-0 flex-col gap-2.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-slate-50 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">From</span>
                  <select
                    aria-label="Previous version"
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    className="rounded border bg-white px-2 py-1 text-xs font-medium"
                  >
                    <option value="empty">Empty document</option>
                    {versions.map((v) => (
                      <option key={v.id} value={v.id}>
                        Version {v.versionNumber} — {v.message.slice(0, 22)}
                      </option>
                    ))}
                  </select>
                </label>

                <span className="text-muted-foreground">→</span>

                <label className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">To</span>
                  <select
                    aria-label="Selected version"
                    value={toId}
                    onChange={(e) => setToId(e.target.value)}
                    className="rounded border bg-white px-2 py-1 text-xs font-medium"
                  >
                    <option value="current">Current version</option>
                    {versions.map((v) => (
                      <option key={v.id} value={v.id}>
                        Version {v.versionNumber} — {v.message.slice(0, 22)}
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
                  <button
                    type="button"
                    onClick={() => setMode('text')}
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium transition',
                      mode === 'text' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('html')}
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium transition',
                      mode === 'html' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    Formatting
                  </button>
                </div>

                <Button type="button" variant="outline" size="sm" onClick={() => void handleCopyDiff()} disabled={!diff}>
                  {copiedDiff ? <CheckIcon className="size-3.5 text-emerald-600" /> : <CopyIcon className="size-3.5" />}
                  {copiedDiff ? 'Copied' : 'Copy'}
                </Button>

                {selectedVersion && !isLatestSelected && (
                  <Button type="button" size="sm" onClick={() => void handleRestore()} disabled={isRestoring}>
                    {isRestoring ? <Loader2Icon className="size-3.5 animate-spin" /> : <RotateCcwIcon className="size-3.5" />}
                    Restore version {selectedVersion.versionNumber}
                  </Button>
                )}
              </div>
            </div>

            {diff && mode === 'text' && diff.hasFormattingChanges && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <span>Only formatting or styling changed between these versions.</span>
                <button
                  type="button"
                  onClick={() => setMode('html')}
                  className="font-semibold text-indigo-700 underline hover:text-indigo-900"
                >
                  View formatting changes
                </button>
              </div>
            )}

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
