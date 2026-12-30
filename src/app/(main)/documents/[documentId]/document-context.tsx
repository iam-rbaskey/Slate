'use client';

import { type PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useDebounce } from '@/hooks/use-debounce';
import { getDocumentPath } from '@/lib/document-url';
import { listVersions, saveVersion, updateDocument } from '@/lib/documents-api';
import { cacheDocumentSnapshot, clearOfflinePatch, getOfflinePatch, saveOfflinePatch } from '@/lib/offline-store';
import { AUTO_VERSION_IDLE_MS } from '@/lib/plans';
import { useEditorStore } from '@/store/use-editor-store';
import type { DocumentVersionSummary, LocalDocument } from '@/types/document';
import { type PageSettings, mergePageSettings } from '@/types/page-settings';

export type SaveStatus = 'saved' | 'saving' | 'offline' | 'error';
export type NavTab = 'home' | 'file' | 'edit' | 'insert' | 'format' | 'view' | 'document' | 'version' | 'help';
export type ContextPanelId =
  | 'font'
  | 'paragraph'
  | 'colors'
  | 'styles'
  | 'link'
  | 'export'
  | 'templates'
  | 'rename'
  | 'trash'
  | 'find'
  | 'case'
  | 'table'
  | 'image'
  | 'code'
  | 'layout-blocks'
  | 'references'
  | 'visuals'
  | 'breaks'
  | 'covers'
  | 'lists'
  | 'display'
  | 'zoom'
  | 'outline'
  | 'structure'
  | 'page-setup'
  | 'headers'
  | 'stats'
  | 'save-revision'
  | 'versions'
  | 'compare'
  | 'shortcuts'
  | 'formats';

const DEFAULT_PANEL_FOR_TAB: Record<NavTab, ContextPanelId> = {
  home: 'font',
  file: 'export',
  edit: 'find',
  insert: 'table',
  format: 'font',
  view: 'display',
  document: 'page-setup',
  version: 'versions',
  help: 'shortcuts',
};

const WORKSPACE_STORAGE_KEY = 'slate:ws-layout-v4';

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
  currentPage: number;
  setCurrentPage: (page: number) => void;
  showRuler: boolean;
  showFormattingMarks: boolean;
  mobilePrintLayout: boolean;
  focusMode: boolean;
  activeNavTab: NavTab;
  activeContextPanel: ContextPanelId;
  isContextPanelOpen: boolean;
  rightPanelWidth: number;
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
  isPdfExportOpen: boolean;
  selectNavTab: (tab: NavTab, defaultPanel?: ContextPanelId) => void;
  setActiveContextPanel: (panel: ContextPanelId) => void;
  setIsContextPanelOpen: (open: boolean) => void;
  setRightPanelWidth: (width: number) => void;
  openVersionsCompare: () => void;
  resetWorkspace: () => void;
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
  setIsPdfExportOpen: (open: boolean) => void;
  setZoom: (zoom: number) => void;
  setShowRuler: (show: boolean) => void;
  setShowFormattingMarks: (show: boolean) => void;
  setMobilePrintLayout: (enabled: boolean) => void;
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
  const [currentPage, setCurrentPage] = useState(1);
  const [showRuler, setShowRuler] = useState(true);
  const [showFormattingMarks, setShowFormattingMarks] = useState(false);
  const [mobilePrintLayout, setMobilePrintLayout] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  // Default: Home tab active -> Text & Font properties open on desktop; collapsed on phones so the document stays visible.
  const [activeNavTab, setActiveNavTab] = useState<NavTab>('home');
  const [activeContextPanel, setActiveContextPanelState] = useState<ContextPanelId>('font');
  const [isContextPanelOpen, setIsContextPanelOpen] = useState(true);
  const [rightPanelWidth, setRightPanelWidthState] = useState(328);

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
  const [isPdfExportOpen, setIsPdfExportOpen] = useState(false);

  const pendingPatchRef = useRef<DocumentPatch>({});
  const dirtyForVersionRef = useRef<{ title: string; content: string; leftMargin: number; rightMargin: number; message?: string } | null>(
    null,
  );
  const isRecordingVersionRef = useRef(false);
  const pendingHydrationContentRef = useRef<string | null>(null);
  const storageKey = `slate:page-settings:${initialDocument.id}`;
  const editorInstance = useEditorStore((state) => state.editor);

  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsContextPanelOpen(false);
    }
    try {
      const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { width?: number };
      if (typeof saved.width === 'number' && saved.width >= 208 && saved.width <= 540) {
        setRightPanelWidthState(saved.width);
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const selectNavTab = useCallback((tab: NavTab, defaultPanel?: ContextPanelId) => {
    setActiveNavTab(tab);
    setActiveContextPanelState(defaultPanel ?? DEFAULT_PANEL_FOR_TAB[tab]);
    setIsContextPanelOpen(true);
  }, []);

  const setActiveContextPanel = useCallback((panel: ContextPanelId) => {
    setActiveContextPanelState(panel);
    setIsContextPanelOpen(true);
  }, []);

  const setRightPanelWidth = useCallback((width: number) => {
    const clamped = Math.max(208, Math.min(540, Math.round(width)));
    setRightPanelWidthState(clamped);
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify({ width: clamped }));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const setIsSuggesting = useCallback((enabled: boolean) => {
    setIsSuggestingState(enabled);
    const editor = useEditorStore.getState().editor;
    if (editor) {
      editor.commands.setSuggestingMode(enabled);
    }
  }, []);

  const openVersionsCompare = useCallback(() => {
    setActiveNavTab('version');
    setActiveContextPanelState('compare');
    setIsContextPanelOpen(true);
  }, []);

  const resetWorkspace = useCallback(() => {
    setActiveNavTab('home');
    setActiveContextPanelState('font');
    setIsContextPanelOpen(true);
    setRightPanelWidthState(328);
    setShowRuler(true);
    try {
      window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }, []);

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

  const syncQueuedPatch = useCallback(
    async (notify = true) => {
      const queued = await getOfflinePatch(initialDocument.id);
      if (!queued || Object.keys(queued.patch).length === 0) return false;
      try {
        const updated = await updateDocument(initialDocument.id, queued.patch);
        await clearOfflinePatch(initialDocument.id);
        await cacheDocumentSnapshot(updated);
        setDocument(updated);
        setSaveStatus('saved');
        setIsOffline(false);
        if (notify) toast.success('Back online — synced your offline edits.');
        return true;
      } catch {
        setSaveStatus('offline');
        return false;
      }
    },
    [initialDocument.id],
  );

  // Cache document snapshot and hydrate any unsynced local edits on load.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;

    const initOffline = async () => {
      const online = window.navigator.onLine;
      setIsOffline(!online);
      const queued = await getOfflinePatch(initialDocument.id);
      if (cancelled) return;

      if (queued && Object.keys(queued.patch).length > 0) {
        const merged: LocalDocument = {
          ...initialDocument,
          ...(queued.patch.title !== undefined ? { title: queued.patch.title } : {}),
          ...(queued.patch.content !== undefined ? { content: queued.patch.content } : {}),
          ...(queued.patch.leftMargin !== undefined ? { leftMargin: queued.patch.leftMargin } : {}),
          ...(queued.patch.rightMargin !== undefined ? { rightMargin: queued.patch.rightMargin } : {}),
        };
        setDocument(merged);
        if (queued.patch.leftMargin !== undefined) setLeftMarginState(queued.patch.leftMargin);
        if (queued.patch.rightMargin !== undefined) setRightMarginState(queued.patch.rightMargin);
        if (queued.patch.pageSettings) {
          setPageSettings((prev) => mergePageSettings({ ...prev, ...queued.patch.pageSettings }));
        }
        if (queued.patch.content !== undefined) {
          const ed = useEditorStore.getState().editor;
          if (ed && !ed.isDestroyed) {
            ed.commands.setContent(queued.patch.content, { emitUpdate: false });
          } else {
            pendingHydrationContentRef.current = queued.patch.content;
          }
        }
        if (online) {
          await syncQueuedPatch(true);
        } else {
          setSaveStatus('offline');
        }
      } else {
        await cacheDocumentSnapshot(initialDocument);
        if (!online) setSaveStatus('offline');
      }
    };

    void initOffline();
    return () => {
      cancelled = true;
    };
  }, [initialDocument, syncQueuedPatch]);

  // Apply deferred offline content once the Tiptap editor finishes mounting.
  useEffect(() => {
    if (!editorInstance || pendingHydrationContentRef.current === null) return;
    const html = pendingHydrationContentRef.current;
    pendingHydrationContentRef.current = null;
    editorInstance.commands.setContent(html, { emitUpdate: false });
    useEditorStore.getState().notifyChange();
  }, [editorInstance]);

  // Listen to browser online/offline transitions.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOffline(false);
      void syncQueuedPatch(true);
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
  }, [syncQueuedPatch]);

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
    if (typeof window !== 'undefined' && !window.navigator.onLine) return;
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
    if (typeof window !== 'undefined' && !window.navigator.onLine) return;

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

      // Always keep local state immediately consistent offline or online.
      setDocument((prev) => ({
        ...prev,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.content !== undefined ? { content: patch.content } : {}),
        ...(patch.leftMargin !== undefined ? { leftMargin: patch.leftMargin } : {}),
        ...(patch.rightMargin !== undefined ? { rightMargin: patch.rightMargin } : {}),
        updatedAt: Date.now(),
      }));

      // If offline, write straight to IndexedDB without failing a network request.
      if (typeof window !== 'undefined' && !window.navigator.onLine) {
        await saveOfflinePatch(initialDocument.id, patch as Record<string, unknown>);
        setIsOffline(true);
        setSaveStatus('offline');
        return;
      }

      setSaveStatus('saving');
      try {
        const updated = await updateDocument(initialDocument.id, patch);
        await clearOfflinePatch(initialDocument.id);
        await cacheDocumentSnapshot(updated);
        setDocument(updated);
        setSaveStatus('saved');
        setIsOffline(false);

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
      } catch {
        // Network loss or transient backend error: persist safely locally for automatic sync.
        await saveOfflinePatch(initialDocument.id, patch as Record<string, unknown>);
        setIsOffline(typeof window !== 'undefined' && !window.navigator.onLine);
        setSaveStatus('offline');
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
      // Mirror immediately to localStorage/IDB when offline so edits survive refresh/tab close.
      if (typeof window !== 'undefined' && !window.navigator.onLine) {
        setSaveStatus('offline');
        void saveOfflinePatch(initialDocument.id, patch as Record<string, unknown>);
      } else {
        setSaveStatus('saving');
      }
      flushPendingPatch();
    },
    [flushPendingPatch, initialDocument.id],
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
    void cacheDocumentSnapshot(doc);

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
      currentPage,
      setCurrentPage,
      showRuler,
      showFormattingMarks,
      mobilePrintLayout,
      focusMode,
      activeNavTab,
      activeContextPanel,
      isContextPanelOpen,
      rightPanelWidth,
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
      isPdfExportOpen,
      selectNavTab,
      setActiveContextPanel,
      setIsContextPanelOpen,
      setRightPanelWidth,
      openVersionsCompare,
      resetWorkspace,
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
      setIsPdfExportOpen,
      setZoom,
      setShowRuler,
      setShowFormattingMarks,
      setMobilePrintLayout,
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
      currentPage,
      showRuler,
      showFormattingMarks,
      mobilePrintLayout,
      focusMode,
      activeNavTab,
      activeContextPanel,
      isContextPanelOpen,
      rightPanelWidth,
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
      isPdfExportOpen,
      selectNavTab,
      setActiveContextPanel,
      setRightPanelWidth,
      openVersionsCompare,
      resetWorkspace,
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
