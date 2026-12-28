'use client';

import { Minimize2Icon } from 'lucide-react';

import { QuickSwitcher } from '@/components/quick-switcher';
import { cn } from '@/lib/utils';
import type { LocalDocument } from '@/types/document';

import { AccessibilityDialog } from './accessibility-dialog';
import { BacklinksPanel } from './backlinks-panel';
import { FloatingBubbleMenu } from './bubble-menu';
import { DocumentProvider, useDocument } from './document-context';
import { DrawingDialog } from './drawing-dialog';
import { Editor } from './editor';
import { FindReplaceDialog } from './find-replace-dialog';
import { FootnotesPanel } from './footnotes-panel';
import { ImageSettingsDialog } from './image-dialog';
import { Navbar } from './navbar';
import { OutlineSidebar } from './outline-sidebar';
import { PageHeaderBanner } from './page-header-banner';
import { PageSetupDialog } from './page-setup-dialog';
import { ProofingDialog } from './proofing-dialog';
import { ReferencesDialog } from './references-dialog';
import { ReviewToolbar } from './review-toolbar';
import { ShortcutsDialog } from './shortcuts-dialog';
import { SlashCommandMenu } from './slash-menu';
import { SnippetsDialog } from './snippets-dialog';
import { StatusBar } from './status-bar';
import { StylesDialog } from './styles-panel';
import { SymbolsDialog } from './symbols-dialog';
import { TableToolbar } from './table-toolbar';
import { Toolbar } from './toolbar';
import { VersionHistoryDialog } from './version-history-dialog';
import { WikiLinkMenu } from './wiki-link-menu';
import { WordCountDialog } from './word-count-dialog';

interface DocumentProps {
  initialDocument: LocalDocument;
}

const DocumentShell = ({ initialContent }: { initialContent: string }) => {
  const {
    focusMode,
    setFocusMode,
    showOutline,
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
    openHistory,
    setIsPageSetupOpen,
  } = useDocument();

  return (
    <div className="min-h-screen bg-[#fafbfd] dark:bg-slate-950">
      {!focusMode && (
        <div className="fixed inset-x-0 top-0 z-20 flex flex-col gap-y-1.5 border-b border-slate-200/70 bg-[#FAFBFD] px-4 pb-1.5 pt-2 dark:border-slate-800 dark:bg-slate-900 print:hidden">
          <Navbar />
          <Toolbar />
          <ReviewToolbar />
          <TableToolbar />
        </div>
      )}

      {focusMode && (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed right-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-xs font-medium shadow-md hover:bg-slate-50 print:hidden"
        >
          <Minimize2Icon className="size-3.5" />
          Exit Focus Mode
        </button>
      )}

      {!focusMode && <OutlineSidebar />}

      <div
        className={cn('pb-14 transition-[padding] print:p-0', focusMode ? 'pt-6' : 'pt-[134px]', !focusMode && showOutline && 'md:pl-60')}
      >
        <PageHeaderBanner />
        <Editor initialContent={initialContent} />
        <FootnotesPanel />
        <BacklinksPanel />
      </div>

      {!focusMode && <StatusBar />}

      <FloatingBubbleMenu />
      <SlashCommandMenu />
      <WikiLinkMenu />
      <QuickSwitcher
        extraActions={[
          { id: 'history', label: 'Open Version History', hint: 'Editor', onSelect: openHistory },
          { id: 'styles', label: 'Open Style Gallery', hint: 'Editor', onSelect: () => setIsStylesOpen(true) },
          { id: 'snippets', label: 'Insert Reusable Snippet', hint: 'Editor', onSelect: () => setIsSnippetsOpen(true) },
          { id: 'page-setup', label: 'Open Page Setup', hint: 'Editor', onSelect: () => setIsPageSetupOpen(true) },
        ]}
      />

      <FindReplaceDialog />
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
