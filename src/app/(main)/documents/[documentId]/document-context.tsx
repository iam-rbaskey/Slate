'use client';

import { type PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useDebounce } from '@/hooks/use-debounce';
import { getDocumentPath } from '@/lib/document-url';
import { listVersions, saveVersion, updateDocument } from '@/lib/documents-api';
import { clearOfflinePatch, getOfflinePatch, saveOfflinePatch } from '@/lib/offline-store';
import { AUTO_VERSION_IDLE_MS } from '@/lib/plans';
import { useEditorStore } from '@/store/use-editor-store';
import type { DocumentVersionSummary, LocalDocument } from '@/types/document';
import { type PageSettings, mergePageSettings } from '@/types/page-settings';

export type SaveStatus = 'saved' | 'saving' | 'offline' | 'error';

interface DocumentPatch {
  title?: string;
  content?: string;
  leftMargin?: number;
  rightMargin?: number;
  pageSettings?: Partial<PageSettings>;
}

interface DocumentContextValue {
  document: LocalDocument;
  saveStatus: SaveStatus;
  isOffline: boolean;
  isSuggesting: boolean;
  setIsSuggesting: (enabled: boolean) => void;
  leftMargin: number;
  rightMargin: number;
  versions: DocumentVersionSummary[];
  pageSettings: PageSettings;
  zoom: number;
  totalPages: number;
  setTotalPages: (pages: number) => void;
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
  isStylesOpen: boolean;
  isReferencesOpen: boolean;
  isProofingOpen: boolean;
  isAccessibilityOpen: boolean;
  isDrawingOpen: boolean;
  isImageOptionsOpen: boolean;
  isSnippetsOpen: boolean;
  openHistory: () => void;
  setIsHistoryOpen: (open: boolean) => void;
  setIsFindOpen: (open: boolean) => void;
  setIsPageSetupOpen: (open: boolean) => void;
  setIsSymbolsOpen: (open: boolean) => void;
  setIsWordCountOpen: (open: boolean) => void;
  setIsShortcutsOpen: (open: boolean) => void;
  setIsStylesOpen: (open: boolean) => void;
  setIsReferencesOpen: (open: boolean) => void;
  setIsProofingOpen: (open: boolean) => void;
  setIsAccessibilityOpen: (open: boolean) => void;
  setIsDrawingOpen: (open: boolean) => void;
  setIsImageOptionsOpen: (open: boolean) => void;
  setIsSnippetsOpen: (open: boolean) => void;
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
  const [isOffline, setIsOffline] = useState(false);
  const [isSuggesting, setIsSuggestingState] = useState(false);
  const [leftMargin, setLeftMarginState] = useState(initialDocument.leftMargin);
  const [rightMargin, setRightMarginState] = useState(initialDocument.rightMargin);
  const [versions, setVersions] = useState<DocumentVersionSummary[]>([]);
  const [pageSettings, setPageSettings] = useState<PageSettings>(() => mergePageSettings(initialDocument.pageSettings));
  const [zoom, setZoom] = useState(100);
  const [totalPages, setTotalPages] = useState(1);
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
  const [isStylesOpen, setIsStylesOpen] = useState(false);
  const [isReferencesOpen, setIsReferencesOpen] = useState(false);
  const [isProofingOpen, setIsProofingOpen] = useState(false);
  const [isAccessibilityOpen, setIsAccessibilityOpen] = useState(false);
  const [isDrawingOpen, setIsDrawingOpen] = useState(false);
  const [isImageOptionsOpen, setIsImageOptionsOpen] = useState(false);
  const [isSnippetsOpen, setIsSnippetsOpen] = useState(false);

  const pendingPatchRef = useRef<DocumentPatch>({});
  const dirtyForVersionRef = useRef<{ title: string; content: string; leftMargin: number; rightMargin: number; message?: string } | null>(
    null,
  );
  const isRecordingVersionRef = useRef(false);
  const storageKey = `slate:page-settings:${initialDocument.id}`;

  // Hydrate page settings from localStorage if DB page_settings column is empty/pre-migration.
  useEffect(() => {
    const dbHasSettings = initialDocument.pageSettings && Object.keys(initialDocument.pageSettings).length > 0;
    if (dbHasSettings) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        setPageSettings(mergePageSettings(JSON.parse(raw) as Partial<PageSettings>));
      }
    } catch {
      // Ignore storage read errors.
    }
  }, [initialDocument.pageSettings, storageKey]);

  const setIsSuggesting = useCallback((enabled: boolean) => {
    setIsSuggestingState(enabled);
    const editor = useEditorStore.getState().editor;
    if (editor) {
      editor.commands.setSuggestingMode(enabled);
    }
  }, []);

  // Track connectivity & auto-flush IndexedDB offline queue on reconnect.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOffline(!window.navigator.onLine);

    const handleOnline = async () => {
      setIsOffline(false);
      const queued = await getOfflinePatch(initialDocument.id);
      if (queued) {
        try {
          const updated = await updateDocument(initialDocument.id, queued.patch);
          setDocument(updated);
          await clearOfflinePatch(initialDocument.id);
          setSaveStatus('saved');
          toast.success('Back online — synced your offline changes.');
        } catch {
          setSaveStatus('offline');
        }
      }
    };
    const handleOffline = () => {
      setIsOffline(true);
      setSaveStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [initialDocument.id]);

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
      // Quiet on background version refresh failures.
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
      const response = await saveVersion(initialDocument.id, {
        title: pending.title,
        content: pending.content,
        leftMargin: pending.leftMargin,
        rightMargin: pending.rightMargin,
        message: pending.message,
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
  }, AUTO_VERSION_IDLE_MS);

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
      if (patch.pageSettings !== undefined) delete pendingPatchRef.current.pageSettings;

      setSaveStatus('saving');
      try {
        const updated = await updateDocument(initialDocument.id, patch);
        await clearOfflinePatch(initialDocument.id);
        setDocument(updated);
        setSaveStatus('saved');
        setIsOffline(false);

        // Keep Option B title slug in sync in the URL bar without reloading the editor.
        if (patch.title !== undefined && updated.publicId && typeof window !== 'undefined') {
          const nextPath = getDocumentPath(updated);
          if (window.location.pathname !== nextPath) {
            window.history.replaceState(null, '', nextPath);
          }
        }

        const marginOnly =
          patch.title === undefined &&
          patch.content === undefined &&
          patch.pageSettings === undefined &&
          (patch.leftMargin !== undefined || patch.rightMargin !== undefined);

        if (patch.title !== undefined || patch.content !== undefined || marginOnly) {
          dirtyForVersionRef.current = {
            title: updated.title,
            content: updated.content,
            leftMargin: updated.leftMargin,
            rightMargin: updated.rightMargin,
            message: marginOnly ? `Changed page margins (L: ${updated.leftMargin}px, R: ${updated.rightMargin}px)` : undefined,
          };
          scheduleVersionSnapshot();
        }
      } catch (error) {
        if (typeof window !== 'undefined' && !window.navigator.onLine) {
          await saveOfflinePatch(initialDocument.id, patch as Record<string, unknown>);
          setIsOffline(true);
          setSaveStatus('offline');
          return;
        }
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
      setSaveStatus(isOffline ? 'offline' : 'saving');
      flushPendingPatch();
    },
    [flushPendingPatch, isOffline],
  );

  const updatePageSettings = useCallback(
    (patch: Partial<PageSettings>) => {
      setPageSettings((prev) => {
        const next = mergePageSettings({ ...prev, ...patch });
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore quota errors.
        }
        scheduleSave({ pageSettings: next });
        return next;
      });
    },
    [scheduleSave, storageKey],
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
    setLeftMarginState(doc.leftMargin);
    setRightMarginState(doc.rightMargin);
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
      isOffline,
      isSuggesting,
      setIsSuggesting,
      leftMargin,
      rightMargin,
      versions,
      pageSettings,
      zoom,
      totalPages,
      setTotalPages,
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
      isStylesOpen,
      isReferencesOpen,
      isProofingOpen,
      isAccessibilityOpen,
      isDrawingOpen,
      isImageOptionsOpen,
      isSnippetsOpen,
      openHistory,
      setIsHistoryOpen,
      setIsFindOpen,
      setIsPageSetupOpen,
      setIsSymbolsOpen,
      setIsWordCountOpen,
      setIsShortcutsOpen,
      setIsStylesOpen,
      setIsReferencesOpen,
      setIsProofingOpen,
      setIsAccessibilityOpen,
      setIsDrawingOpen,
      setIsImageOptionsOpen,
      setIsSnippetsOpen,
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
      isOffline,
      isSuggesting,
      setIsSuggesting,
      leftMargin,
      rightMargin,
      versions,
      pageSettings,
      zoom,
      totalPages,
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
      isStylesOpen,
      isReferencesOpen,
      isProofingOpen,
      isAccessibilityOpen,
      isDrawingOpen,
      isImageOptionsOpen,
      isSnippetsOpen,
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
