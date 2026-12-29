'use client';

import { format, formatDistanceToNow } from 'date-fns';
import { CheckIcon, CopyIcon, CopyPlusIcon, EyeIcon, HistoryIcon, Loader2Icon, PinIcon, RotateCcwIcon, TagIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { DiffStatBar, DiffViewer } from '@/components/diff-viewer';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ThemedSelect } from '@/components/ui/themed-select';
import { formatUnifiedDiff } from '@/lib/diff';
import { getDocumentPath } from '@/lib/document-url';
import { createDocument, getVersionDiff, getVersionFull, restoreVersion, updateVersionMeta } from '@/lib/documents-api';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import type { DiffMode, VersionDiffResponse } from '@/types/document';

import { useDocument } from './document-context';

export const VersionHistoryDialog = () => {
  const router = useRouter();
  const { document: doc, versions, isHistoryOpen, setIsHistoryOpen, applyRestoredState } = useDocument();

  const [fromId, setFromId] = useState<string>('empty');
  const [toId, setToId] = useState<string>('current');
  const [mode, setMode] = useState<DiffMode>('text');
  const [previewTab, setPreviewTab] = useState<'diff' | 'visual'>('diff');
  const [diff, setDiff] = useState<VersionDiffResponse | null>(null);
  const [visualHtml, setVisualHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [copiedDiff, setCopiedDiff] = useState(false);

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

    if (previewTab === 'visual') {
      const targetPromise = toId === 'current' ? Promise.resolve(currentContent) : getVersionFull(doc.id, toId).then((v) => v.content);
      targetPromise
        .then((html) => {
          if (!cancelled) setVisualHtml(html);
        })
        .catch(() => {
          if (!cancelled) setVisualHtml('');
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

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
  }, [isHistoryOpen, previewTab, doc.id, doc.title, doc.content, fromId, toId, mode]);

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

  const handleRestoreAsCopy = async () => {
    if (!selectedVersion) return;
    setIsRestoring(true);
    try {
      const full = await getVersionFull(doc.id, selectedVersion.id);
      const copy = await createDocument({
        title: `${doc.title} (v${selectedVersion.versionNumber} copy)`,
        initialContent: full.content,
        kind: doc.kind,
        language: doc.language,
      });
      toast.success('Created a copy from this version.');
      setIsHistoryOpen(false);
      router.push(getDocumentPath(copy));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to copy version.');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleTogglePin = async (versionId: string, currentPinned: boolean) => {
    try {
      const result = await updateVersionMeta(doc.id, versionId, { isPinned: !currentPinned });
      applyRestoredState(doc, result.versions);
      toast.success(!currentPinned ? 'Version pinned (protected from cleanup).' : 'Version unpinned.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update pin.');
    }
  };

  const handleLabelVersion = async (versionId: string, currentLabel: string | null | undefined) => {
    const next = window.prompt('Name this version (e.g. "Final sent to client"):', currentLabel ?? '');
    if (next === null) return;
    try {
      const result = await updateVersionMeta(doc.id, versionId, { label: next });
      applyRestoredState(doc, result.versions);
      toast.success('Version label updated.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to label version.');
    }
  };

  const isLatestSelected = selectedVersion && versions.length > 0 && selectedVersion.id === versions[0].id;

  return (
    <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <DialogContent className="flex h-[90dvh] max-w-6xl flex-col gap-3 p-4 sm:h-[84vh] sm:p-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HistoryIcon className="size-5 text-indigo-600" />
            Version History
            <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {versions.length} {versions.length === 1 ? 'version' : 'versions'}
            </span>
          </DialogTitle>
          <DialogDescription>
            Every edit and formatting change is saved automatically. Pin or name key versions to keep them permanently.
          </DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[310px_1fr]">
          {/* Version Timeline */}
          <div className="flex max-h-[32dvh] min-h-0 flex-col overflow-hidden rounded-md border bg-slate-50/70 md:max-h-none">
            <div className="border-b bg-slate-100/80 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Saved Versions
            </div>

            <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-2">
              {versions.map((version, index) => {
                const isSelected = toId === version.id;
                return (
                  <div
                    key={version.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectVersion(version.id, version.parentId)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSelectVersion(version.id, version.parentId)}
                    className={cn(
                      'flex w-full cursor-pointer flex-col gap-1 rounded-md border p-2.5 text-left transition',
                      isSelected ? 'border-indigo-500 bg-white shadow-sm ring-1 ring-indigo-200' : 'border-transparent hover:bg-white',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        Version {version.versionNumber}
                        {version.isPinned && <PinIcon className="size-3 fill-amber-500 text-amber-600" />}
                        {index === 0 && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">Current</span>
                        )}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          title={version.isPinned ? 'Unpin version' : 'Pin version'}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleTogglePin(version.id, version.isPinned);
                          }}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-amber-600"
                        >
                          <PinIcon className={cn('size-3', version.isPinned && 'fill-amber-500 text-amber-600')} />
                        </button>
                        <button
                          type="button"
                          title="Name this version"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleLabelVersion(version.id, version.label);
                          }}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <TagIcon className="size-3" />
                        </button>
                        <span className="ml-1 text-[10px] text-muted-foreground" title={format(new Date(version.createdAt), 'PPpp')}>
                          {format(new Date(version.createdAt), 'p')}
                        </span>
                      </div>
                    </div>

                    {version.label && (
                      <span className="inline-flex w-fit rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        {version.label}
                      </span>
                    )}

                    <p className="line-clamp-2 text-xs font-medium text-slate-700">{version.message}</p>

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                      <span className="text-muted-foreground">{formatDistanceToNow(new Date(version.createdAt), { addSuffix: true })}</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-medium text-emerald-700">+{version.additions}</span>
                        <span className="font-medium text-rose-700">-{version.deletions}</span>
                        <DiffStatBar additions={version.additions} deletions={version.deletions} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Changes / Visual Preview Pane */}
          <div className="flex min-h-0 flex-col gap-2.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-slate-50 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-[var(--ws-text-muted)]">From</span>
                  <ThemedSelect
                    ariaLabel="Previous version"
                    value={fromId}
                    onValueChange={setFromId}
                    className="h-7 w-44"
                    options={[
                      { value: 'empty', label: 'Empty document' },
                      ...versions.map((v) => ({
                        value: v.id,
                        label: `v${v.versionNumber} — ${v.label || v.message.slice(0, 22)}`,
                      })),
                    ]}
                  />
                </div>

                <span className="text-[var(--ws-text-muted)]">→</span>

                <div className="flex items-center gap-1.5">
                  <span className="text-[var(--ws-text-muted)]">To</span>
                  <ThemedSelect
                    ariaLabel="Selected version"
                    value={toId}
                    onValueChange={setToId}
                    className="h-7 w-44"
                    options={[
                      { value: 'current', label: 'Current version' },
                      ...versions.map((v) => ({
                        value: v.id,
                        label: `v${v.versionNumber} — ${v.label || v.message.slice(0, 22)}`,
                      })),
                    ]}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center rounded-md border bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewTab('diff');
                      setMode('text');
                    }}
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium',
                      previewTab === 'diff' && mode === 'text' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewTab('diff');
                      setMode('html');
                    }}
                    className={cn(
                      'rounded px-2 py-0.5 text-xs font-medium',
                      previewTab === 'diff' && mode === 'html' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    Formatting
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('visual')}
                    className={cn(
                      'inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium',
                      previewTab === 'visual' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                    )}
                  >
                    <EyeIcon className="size-3" /> Preview
                  </button>
                </div>

                {previewTab === 'diff' && (
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleCopyDiff()} disabled={!diff}>
                    {copiedDiff ? <CheckIcon className="size-3.5 text-emerald-600" /> : <CopyIcon className="size-3.5" />}
                    {copiedDiff ? 'Copied' : 'Copy'}
                  </Button>
                )}

                {selectedVersion && (
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleRestoreAsCopy()} disabled={isRestoring}>
                    <CopyPlusIcon className="size-3.5" /> Restore as copy
                  </Button>
                )}

                {selectedVersion && !isLatestSelected && (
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
              ) : previewTab === 'visual' ? (
                <div className="grid h-full grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="overflow-auto rounded-md border bg-white p-5">
                    <p className="mb-2 border-b pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Selected Version Preview
                    </p>
                    <div className="tiptap text-sm" dangerouslySetInnerHTML={{ __html: visualHtml }} />
                  </div>
                  <div className="overflow-auto rounded-md border bg-white p-5">
                    <p className="mb-2 border-b pb-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-600">Current Document</p>
                    <div
                      className="tiptap text-sm"
                      dangerouslySetInnerHTML={{ __html: useEditorStore.getState().editor?.getHTML() ?? doc.content }}
                    />
                  </div>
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
