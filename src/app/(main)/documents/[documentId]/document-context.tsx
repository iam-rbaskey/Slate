'use client';

import { type PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useDebounce } from '@/hooks/use-debounce';
import { listVersions, saveVersion, updateDocument } from '@/lib/documents-api';
import { useEditorStore } from '@/store/use-editor-store';
import type { DocumentVersionSummary, LocalDocument } from '@/types/document';
import { DEFAULT_PAGE_SETTINGS, type PageSettings } from '@/types/page-settings';

export type SaveStatus = 'saved' | 'saving' | 'error';

interface DocumentPatch {
  title?: string;
  content?: string;
  leftMargin?: number;
  rightMargin?: number;
}

interface DocumentContextValue {
  document: LocalDocument;
  saveStatus: SaveStatus;
  leftMargin: number;
  rightMargin: number;
  versions: DocumentVersionSummary[];
  pageSettings: PageSettings;
  zoom: number;
  showRuler: boolean;
  showOutline: boolean;
  showFormattingMarks: boolean;
  focusMode: boolean;
  isHistoryOpen: boolean;
  isFindOpen: boolean;
  isPageSetupOpen: boolean;
  isSymbolsOpen: boolean;
  isWordCountOpen: boolean;
  isShortcutsOpen: boolean;
  openHistory: () => void;
  setIsHistoryOpen: (open: boolean) => void;
  setIsFindOpen: (open: boolean) => void;
  setIsPageSetupOpen: (open: boolean) => void;
  setIsSymbolsOpen: (open: boolean) => void;
  setIsWordCountOpen: (open: boolean) => void;
  setIsShortcutsOpen: (open: boolean) => void;
  setZoom: (zoom: number) => void;
  setShowRuler: (show: boolean) => void;
  setShowOutline: (show: boolean) => void;
  setShowFormattingMarks: (show: boolean) => void;
  setFocusMode: (focus: boolean) => void;
  updatePageSettings: (patch: Partial<PageSettings>) => void;
  setTitleLocal: (title: string) => void;
  setLeftMargin: (value: number) => void;
  setRightMargin: (value: number) => void;
  savePatch: (patch: DocumentPatch) => Promise<void>;
  scheduleSave: (patch: DocumentPatch) => void;
  refreshVersions: () => Promise<void>;
  applyRestoredState: (doc: LocalDocument, versions: DocumentVersionSummary[]) => void;
}

const DocumentContext = createContext<DocumentContextValue | null>(null);

export const DocumentProvider = ({ initialDocument, children }: PropsWithChildren<{ initialDocument: LocalDocument }>) => {
  const [document, setDocument] = useState<LocalDocument>(initialDocument);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [leftMargin, setLeftMarginState] = useState(initialDocument.leftMargin);
  const [rightMargin, setRightMarginState] = useState(initialDocument.rightMargin);
  const [versions, setVersions] = useState<DocumentVersionSummary[]>([]);
  const [pageSettings, setPageSettings] = useState<PageSettings>(DEFAULT_PAGE_SETTINGS);
  const [zoom, setZoom] = useState(100);
  const [showRuler, setShowRuler] = useState(true);
  const [showOutline, setShowOutline] = useState(false);
  const [showFormattingMarks, setShowFormattingMarks] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [isPageSetupOpen, setIsPageSetupOpen] = useState(false);
  const [isSymbolsOpen, setIsSymbolsOpen] = useState(false);
  const [isWordCountOpen, setIsWordCountOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const pendingPatchRef = useRef<DocumentPatch>({});
  const dirtyForVersionRef = useRef<{ title: string; content: string; message?: string } | null>(null);
  const isRecordingVersionRef = useRef(false);
  const storageKey = `slate:page-settings:${initialDocument.id}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        setPageSettings({ ...DEFAULT_PAGE_SETTINGS, ...(JSON.parse(raw) as Partial<PageSettings>) });
      }
    } catch {
      // Ignore storage read errors.
    }
  }, [storageKey]);

  const updatePageSettings = useCallback(
    (patch: Partial<PageSettings>) => {
      setPageSettings((prev) => {
        const next = { ...prev, ...patch };
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore quota errors.
        }
        return next;
      });
    },
    [storageKey],
  );

  // Global keyboard shortcuts for Find & Replace and Shortcuts modal.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        setIsFindOpen(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const refreshVersions = useCallback(async () => {
    try {
      const response = await listVersions(initialDocument.id);
      setVersions(response.versions);
    } catch {
      // Keep UI quiet on background version refresh failures.
    }
  }, [initialDocument.id]);

  useEffect(() => {
    void refreshVersions();
  }, [refreshVersions]);

  const flushVersionSnapshot = useCallback(async () => {
    const pending = dirtyForVersionRef.current;
    if (!pending || isRecordingVersionRef.current) return;

    dirtyForVersionRef.current = null;
    isRecordingVersionRef.current = true;

    try {
      const editor = useEditorStore.getState().editor;
      const response = await saveVersion(initialDocument.id, {
        title: pending.title,
        content: pending.content,
        message: pending.message,
        jsonSnapshot: editor ? JSON.stringify(editor.getJSON(), null, 2) : '',
        force: Boolean(pending.message),
      });
      setVersions(response.versions);
    } catch {
      dirtyForVersionRef.current = dirtyForVersionRef.current ?? pending;
    } finally {
      isRecordingVersionRef.current = false;
    }
  }, [initialDocument.id]);

  const scheduleVersionSnapshot = useDebounce(() => {
    void flushVersionSnapshot();
  }, 1500);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (window.document.visibilityState === 'hidden') {
        void flushVersionSnapshot();
      }
    };
    window.document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushVersionSnapshot]);

  const savePatch = useCallback(
    async (patch: DocumentPatch) => {
      if (patch.title !== undefined) delete pendingPatchRef.current.title;
      if (patch.content !== undefined) delete pendingPatchRef.current.content;
      if (patch.leftMargin !== undefined) delete pendingPatchRef.current.leftMargin;
      if (patch.rightMargin !== undefined) delete pendingPatchRef.current.rightMargin;

      setSaveStatus('saving');
      try {
        const updated = await updateDocument(initialDocument.id, patch);
        setDocument(updated);
        setSaveStatus('saved');

        const marginOnly =
          patch.title === undefined && patch.content === undefined && (patch.leftMargin !== undefined || patch.rightMargin !== undefined);

        dirtyForVersionRef.current = {
          title: updated.title,
          content: updated.content,
          message: marginOnly ? `Changed page margins (L: ${updated.leftMargin}px, R: ${updated.rightMargin}px)` : undefined,
        };
        scheduleVersionSnapshot();
      } catch (error) {
        setSaveStatus('error');
        toast.error(error instanceof Error ? error.message : 'Failed to save document.');
      }
    },
    [initialDocument.id, scheduleVersionSnapshot],
  );

  const flushPendingPatch = useDebounce(() => {
    const patch = pendingPatchRef.current;
    pendingPatchRef.current = {};

    if (Object.keys(patch).length === 0) return;
    void savePatch(patch);
  }, 400);

  const scheduleSave = useCallback(
    (patch: DocumentPatch) => {
      pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };
      setSaveStatus('saving');
      flushPendingPatch();
    },
    [flushPendingPatch],
  );

  const openHistory = useCallback(() => {
    setIsHistoryOpen(true);
    const pending = pendingPatchRef.current;
    if (Object.keys(pending).length > 0) {
      pendingPatchRef.current = {};
      void savePatch(pending).then(() => flushVersionSnapshot());
    } else if (dirtyForVersionRef.current) {
      void flushVersionSnapshot();
    } else {
      void refreshVersions();
    }
  }, [flushVersionSnapshot, refreshVersions, savePatch]);

  const applyRestoredState = useCallback((doc: LocalDocument, nextVersions: DocumentVersionSummary[]) => {
    pendingPatchRef.current = {};
    dirtyForVersionRef.current = null;
    setDocument(doc);
    setVersions(nextVersions);
    setSaveStatus('saved');

    const editor = useEditorStore.getState().editor;
    if (editor) {
      editor.commands.setContent(doc.content, { emitUpdate: false });
      useEditorStore.getState().notifyChange();
    }
  }, []);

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
      versions,
      pageSettings,
      zoom,
      showRuler,
      showOutline,
      showFormattingMarks,
      focusMode,
      isHistoryOpen,
      isFindOpen,
      isPageSetupOpen,
      isSymbolsOpen,
      isWordCountOpen,
      isShortcutsOpen,
      openHistory,
      setIsHistoryOpen,
      setIsFindOpen,
      setIsPageSetupOpen,
      setIsSymbolsOpen,
      setIsWordCountOpen,
      setIsShortcutsOpen,
      setZoom,
      setShowRuler,
      setShowOutline,
      setShowFormattingMarks,
      setFocusMode,
      updatePageSettings,
      setTitleLocal,
      setLeftMargin,
      setRightMargin,
      savePatch,
      scheduleSave,
      refreshVersions,
      applyRestoredState,
    }),
    [
      document,
      saveStatus,
      leftMargin,
      rightMargin,
      versions,
      pageSettings,
      zoom,
      showRuler,
      showOutline,
      showFormattingMarks,
      focusMode,
      isHistoryOpen,
      isFindOpen,
      isPageSetupOpen,
      isSymbolsOpen,
      isWordCountOpen,
      isShortcutsOpen,
      openHistory,
      updatePageSettings,
      setTitleLocal,
      setLeftMargin,
      setRightMargin,
      savePatch,
      scheduleSave,
      refreshVersions,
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
