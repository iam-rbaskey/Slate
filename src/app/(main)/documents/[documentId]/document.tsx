'use client';

import { Minimize2Icon } from 'lucide-react';
import { useState } from 'react';

import { QuickSwitcher } from '@/components/quick-switcher';
import type { LocalDocument } from '@/types/document';

import { AccessibilityDialog } from './accessibility-dialog';
import { BacklinksPanel } from './backlinks-panel';
import { FloatingBubbleMenu } from './bubble-menu';
import { DocumentProvider, useDocument } from './document-context';
import { DrawingDialog } from './drawing-dialog';
import { Editor } from './editor';
import { EditorContextMenu } from './editor-context-menu';
import { FindReplaceDialog } from './find-replace-dialog';
import { FootnotesPanel } from './footnotes-panel';
import { ImageSettingsDialog } from './image-dialog';
import { LeftToolDock } from './left-tool-dock';
import { PageHeaderBanner } from './page-header-banner';
import { PageSetupDialog } from './page-setup-dialog';
import { PdfExportDialog } from './pdf-export-dialog';
import { ProofingDialog } from './proofing-dialog';
import { ReferencesDialog } from './references-dialog';
import { ReviewToolbar } from './review-toolbar';
import { RightPanelDock } from './right-panel-dock';
import { ShortcutsDialog } from './shortcuts-dialog';
import { SlashCommandMenu } from './slash-menu';
import { SnippetsDialog } from './snippets-dialog';
import { StatusBar } from './status-bar';
import { StylesDialog } from './styles-panel';
import { SymbolsDialog } from './symbols-dialog';
import { VersionHistoryDialog } from './version-history-dialog';
import { WelcomeFeaturesDialog } from './welcome-features-dialog';
import { WikiLinkMenu } from './wiki-link-menu';
import { WordCountDialog } from './word-count-dialog';
import { WorkstationTopChrome } from './workstation-menu';

interface DocumentProps {
  initialDocument: LocalDocument;
}

const DocumentShell = ({ initialContent }: { initialContent: string }) => {
  const {
    focusMode,
    setFocusMode,
    isSymbolsOpen,
    setIsSymbolsOpen,
    isStylesOpen,
    setIsStylesOpen,
    isReferencesOpen,
    setIsReferencesOpen,
    isProofingOpen,
    setIsProofingOpen,
    isAccessibilityOpen,
    setIsAccessibilityOpen,
    isDrawingOpen,
    setIsDrawingOpen,
    isImageOptionsOpen,
    setIsImageOptionsOpen,
    isSnippetsOpen,
    setIsSnippetsOpen,
    isPdfExportOpen,
    setIsPdfExportOpen,
    openHistory,
    setIsPageSetupOpen,
  } = useDocument();

  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);

  const handleWindowContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    setContextMenuPos({ x: e.clientX, y: e.clientY });
  };

  return (
    <div
      onContextMenu={handleWindowContextMenu}
      className="workspace-ambient flex h-[100dvh] flex-col overflow-hidden text-[var(--ws-text)] print:block print:h-auto print:overflow-visible print:bg-white print:p-0"
    >
      {/* Fixed edge-to-edge top navbar — no floating style bar */}
      {!focusMode && (
        <header className="glass-chrome z-30 shrink-0 border-b border-[var(--ws-border)] print:hidden">
          <WorkstationTopChrome />
          <ReviewToolbar />
        </header>
      )}

      {focusMode && (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="glass-popover fixed right-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-30 inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-medium text-[var(--ws-text)] sm:right-4 sm:top-4 print:hidden"
        >
          <Minimize2Icon className="size-3.5" />
          Exit Focus Mode
        </button>
      )}

      {/* Fixed Left Spread Toolbar Panel + Central Paper Canvas + Dynamic Right Context Panel */}
      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row print:block">
        {!focusMode && <LeftToolDock />}

        <main className="min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain px-1.5 pb-4 pt-2 sm:px-6 sm:pb-16 sm:pt-6 print:overflow-visible print:bg-white print:p-0">
          <PageHeaderBanner />
          <Editor initialContent={initialContent} />
          <FootnotesPanel />
          <BacklinksPanel />
        </main>

        {!focusMode && <RightPanelDock />}
      </div>

      {!focusMode && <StatusBar />}

      <FloatingBubbleMenu />
      <EditorContextMenu position={contextMenuPos} onClose={() => setContextMenuPos(null)} />
      <SlashCommandMenu />
      <WikiLinkMenu />
      <QuickSwitcher
        extraActions={[
          { id: 'history', label: 'Open Version History', hint: 'Version', onSelect: openHistory },
          { id: 'styles', label: 'Open Style Gallery', hint: 'Format', onSelect: () => setIsStylesOpen(true) },
          { id: 'snippets', label: 'Insert Reusable Snippet', hint: 'Insert', onSelect: () => setIsSnippetsOpen(true) },
          { id: 'page-setup', label: 'Open Page Setup', hint: 'Document', onSelect: () => setIsPageSetupOpen(true) },
        ]}
      />

      <FindReplaceDialog />
      <PdfExportDialog open={isPdfExportOpen} onOpenChange={setIsPdfExportOpen} />
      <VersionHistoryDialog />
      <PageSetupDialog />
      <SymbolsDialog open={isSymbolsOpen} onOpenChange={setIsSymbolsOpen} />
      <StylesDialog open={isStylesOpen} onOpenChange={setIsStylesOpen} />
      <ReferencesDialog open={isReferencesOpen} onOpenChange={setIsReferencesOpen} />
      <ProofingDialog open={isProofingOpen} onOpenChange={setIsProofingOpen} />
      <AccessibilityDialog open={isAccessibilityOpen} onOpenChange={setIsAccessibilityOpen} />
      <DrawingDialog open={isDrawingOpen} onOpenChange={setIsDrawingOpen} />
      <ImageSettingsDialog open={isImageOptionsOpen} onOpenChange={setIsImageOptionsOpen} />
      <SnippetsDialog open={isSnippetsOpen} onOpenChange={setIsSnippetsOpen} />
      <WordCountDialog />
      <ShortcutsDialog />
      <WelcomeFeaturesDialog />
    </div>
  );
};

export const Document = ({ initialDocument }: DocumentProps) => {
  return (
    <DocumentProvider initialDocument={initialDocument}>
      <DocumentShell initialContent={initialDocument.content} />
    </DocumentProvider>
  );
};
