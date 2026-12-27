'use client';

import { Minimize2Icon } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { LocalDocument } from '@/types/document';

import { DocumentProvider, useDocument } from './document-context';
import { Editor } from './editor';
import { FindReplaceDialog } from './find-replace-dialog';
import { Navbar } from './navbar';
import { OutlineSidebar } from './outline-sidebar';
import { PageSetupDialog } from './page-setup-dialog';
import { ShortcutsDialog } from './shortcuts-dialog';
import { StatusBar } from './status-bar';
import { SymbolsDialog } from './symbols-dialog';
import { TableToolbar } from './table-toolbar';
import { Toolbar } from './toolbar';
import { VersionHistoryDialog } from './version-history-dialog';
import { WordCountDialog } from './word-count-dialog';

interface DocumentProps {
  initialDocument: LocalDocument;
}

const DocumentShell = ({ initialContent }: { initialContent: string }) => {
  const { focusMode, setFocusMode, showOutline, isSymbolsOpen, setIsSymbolsOpen } = useDocument();

  return (
    <div className="min-h-screen bg-[#fafbfd]">
      {!focusMode && (
        <div className="fixed inset-x-0 top-0 z-20 flex flex-col gap-y-1.5 border-b border-slate-200/70 bg-[#FAFBFD] px-4 pb-1.5 pt-2 print:hidden">
          <Navbar />
          <Toolbar />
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
        className={cn('pb-12 transition-[padding] print:p-0', focusMode ? 'pt-6' : 'pt-[118px]', !focusMode && showOutline && 'md:pl-60')}
      >
        <Editor initialContent={initialContent} />
      </div>

      {!focusMode && <StatusBar />}

      <FindReplaceDialog />
      <VersionHistoryDialog />
      <PageSetupDialog />
      <SymbolsDialog open={isSymbolsOpen} onOpenChange={setIsSymbolsOpen} />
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
