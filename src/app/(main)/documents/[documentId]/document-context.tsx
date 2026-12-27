'use client';

import { type PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useDebounce } from '@/hooks/use-debounce';
import { commitVersion, getVersionDiff, listVersions, updateDocument } from '@/lib/documents-api';
import { useEditorStore } from '@/store/use-editor-store';
import type { DocumentVersionSummary, LocalDocument, UncommittedStats } from '@/types/document';

export type SaveStatus = 'saved' | 'saving' | 'error';
export type EditorViewMode = 'rich' | 'markdown' | 'json';

interface DocumentContextValue {
  document: LocalDocument;
  saveStatus: SaveStatus;
  leftMargin: number;
  rightMargin: number;
  viewMode: EditorViewMode;
  versions: DocumentVersionSummary[];
  uncommitted: UncommittedStats | null;
  isCommitOpen: boolean;
  isHistoryOpen: boolean;
  setViewMode: (mode: EditorViewMode) => void;
  setIsCommitOpen: (open: boolean) => void;
  setIsHistoryOpen: (open: boolean) => void;
  setTitleLocal: (title: string) => void;
  setLeftMargin: (value: number) => void;
  setRightMargin: (value: number) => void;
  savePatch: (patch: { title?: string; content?: string; leftMargin?: number; rightMargin?: number }) => Promise<void>;
  scheduleSave: (patch: { title?: string; content?: string; leftMargin?: number; rightMargin?: number }) => void;
  refreshVersions: () => Promise<void>;
  commitChanges: (message: string) => Promise<boolean>;
  applyRestoredState: (doc: LocalDocument, versions: DocumentVersionSummary[], uncommitted: UncommittedStats) => void;
}

const DocumentContext = createContext<DocumentContextValue | null>(null);

export const DocumentProvider = ({ initialDocument, children }: PropsWithChildren<{ initialDocument: LocalDocument }>) => {
  const [document, setDocument] = useState<LocalDocument>(initialDocument);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [leftMargin, setLeftMarginState] = useState(initialDocument.leftMargin);
  const [rightMargin, setRightMarginState] = useState(initialDocument.rightMargin);
  const [viewMode, setViewMode] = useState<EditorViewMode>('rich');
  const [versions, setVersions] = useState<DocumentVersionSummary[]>([]);
  const [uncommitted, setUncommitted] = useState<UncommittedStats | null>(null);
  const [isCommitOpen, setIsCommitOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const pendingPatchRef = useRef<{ title?: string; content?: string; leftMargin?: number; rightMargin?: number }>({});
  const latestVersionRef = useRef<DocumentVersionSummary | null>(null);

  const refreshVersions = useCallback(async () => {
    try {
      const response = await listVersions(initialDocument.id);
      setVersions(response.versions);
      setUncommitted(response.uncommitted);
      latestVersionRef.current = response.uncommitted.latestVersion;
    } catch {
      // Keep UI quiet on background version check errors.
    }
  }, [initialDocument.id]);

  useEffect(() => {
    void refreshVersions();
  }, [refreshVersions]);

  const refreshUncommittedStats = useDebounce(async (workingTitle: string, workingContent: string) => {
    const latest = latestVersionRef.current;
    if (!latest) return;

    try {
      const diff = await getVersionDiff(initialDocument.id, {
        from: latest.id,
        to: 'working',
        mode: 'text',
        workingTitle,
        workingContent,
      });
      const hasChanges = diff.additions > 0 || diff.deletions > 0 || workingTitle !== latest.title;
      setUncommitted((prev) =>
        prev
          ? {
              ...prev,
              hasChanges,
              additions: diff.additions,
              deletions: diff.deletions,
            }
          : prev,
      );
    } catch {
      // Ignore transient diff errors during typing.
    }
  }, 700);

  const savePatch = useCallback(
    async (patch: { title?: string; content?: string; leftMargin?: number; rightMargin?: number }) => {
      if (patch.title !== undefined) delete pendingPatchRef.current.title;
      if (patch.content !== undefined) delete pendingPatchRef.current.content;
      if (patch.leftMargin !== undefined) delete pendingPatchRef.current.leftMargin;
      if (patch.rightMargin !== undefined) delete pendingPatchRef.current.rightMargin;

      setSaveStatus('saving');
      try {
        const updated = await updateDocument(initialDocument.id, patch);
        setDocument(updated);
        setSaveStatus('saved');
        if (patch.title !== undefined || patch.content !== undefined) {
          refreshUncommittedStats(updated.title, updated.content);
        }
      } catch (error) {
        setSaveStatus('error');
        toast.error(error instanceof Error ? error.message : 'Failed to save document.');
      }
    },
    [initialDocument.id, refreshUncommittedStats],
  );

  const flushPendingPatch = useDebounce(() => {
    const patch = pendingPatchRef.current;
    pendingPatchRef.current = {};

    if (Object.keys(patch).length === 0) return;
    void savePatch(patch);
  }, 400);

  const scheduleSave = useCallback(
    (patch: { title?: string; content?: string; leftMargin?: number; rightMargin?: number }) => {
      pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };
      setSaveStatus('saving');
      flushPendingPatch();
    },
    [flushPendingPatch],
  );

  const commitChanges = useCallback(
    async (message: string) => {
      const editor = useEditorStore.getState().editor;
      const content = editor ? editor.getHTML() : (pendingPatchRef.current.content ?? document.content);
      const title = pendingPatchRef.current.title ?? document.title;
      const jsonSnapshot = editor ? JSON.stringify(editor.getJSON(), null, 2) : '';

      try {
        const response = await commitVersion(initialDocument.id, {
          message,
          title,
          content,
          jsonSnapshot,
        });
        pendingPatchRef.current = {};
        setDocument((prev) => ({ ...prev, title, content }));
        setVersions(response.versions);
        setUncommitted(response.uncommitted);
        latestVersionRef.current = response.uncommitted.latestVersion;
        setSaveStatus('saved');
        toast.success(`Committed v${response.version.versionNumber}: ${response.version.message}`);
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to commit version.');
        return false;
      }
    },
    [document.content, document.title, initialDocument.id],
  );

  const applyRestoredState = useCallback(
    (doc: LocalDocument, nextVersions: DocumentVersionSummary[], nextUncommitted: UncommittedStats) => {
      pendingPatchRef.current = {};
      setDocument(doc);
      setVersions(nextVersions);
      setUncommitted(nextUncommitted);
      latestVersionRef.current = nextUncommitted.latestVersion;
      setSaveStatus('saved');

      const editor = useEditorStore.getState().editor;
      if (editor) {
        editor.commands.setContent(doc.content, { emitUpdate: false });
        useEditorStore.getState().notifyChange();
      }
    },
    [],
  );

  const setTitleLocal = useCallback((title: string) => {
    setDocument((prev) => ({ ...prev, title }));
  }, []);

  const setLeftMargin = useCallback(
    (value: number) => {
      setLeftMarginState(value);
      scheduleSave({ leftMargin: value });
    },
    [scheduleSave],
  );

  const setRightMargin = useCallback(
    (value: number) => {
      setRightMarginState(value);
      scheduleSave({ rightMargin: value });
    },
    [scheduleSave],
  );

  const value = useMemo<DocumentContextValue>(
    () => ({
      document,
      saveStatus,
      leftMargin,
      rightMargin,
      viewMode,
      versions,
      uncommitted,
      isCommitOpen,
      isHistoryOpen,
      setViewMode,
      setIsCommitOpen,
      setIsHistoryOpen,
      setTitleLocal,
      setLeftMargin,
      setRightMargin,
      savePatch,
      scheduleSave,
      refreshVersions,
      commitChanges,
      applyRestoredState,
    }),
    [
      document,
      saveStatus,
      leftMargin,
      rightMargin,
      viewMode,
      versions,
      uncommitted,
      isCommitOpen,
      isHistoryOpen,
      setTitleLocal,
      setLeftMargin,
      setRightMargin,
      savePatch,
      scheduleSave,
      refreshVersions,
      commitChanges,
      applyRestoredState,
    ],
  );

  return <DocumentContext.Provider value={value}>{children}</DocumentContext.Provider>;
};

export function useDocument(): DocumentContextValue {
  const context = useContext(DocumentContext);
  if (!context) {
    throw new Error('useDocument must be used within a <DocumentProvider />');
  }
  return context;
}
