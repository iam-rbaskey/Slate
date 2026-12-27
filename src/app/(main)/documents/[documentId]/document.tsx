'use client';

import type { LocalDocument } from '@/types/document';

import { CommitDialog } from './commit-dialog';
import { DocumentProvider } from './document-context';
import { Editor } from './editor';
import { Navbar } from './navbar';
import { Toolbar } from './toolbar';
import { VersionHistoryDialog } from './version-history-dialog';

interface DocumentProps {
  initialDocument: LocalDocument;
}

export const Document = ({ initialDocument }: DocumentProps) => {
  return (
    <DocumentProvider initialDocument={initialDocument}>
      <div className="min-h-screen bg-[#fafbfd]">
        <div className="fixed inset-x-0 top-0 z-10 flex flex-col gap-y-2 bg-[#FAFBFD] px-4 pt-2 print:hidden">
          <Navbar />
          <Toolbar />
        </div>

        <div className="pt-[114px] print:pt-0">
          <Editor initialContent={initialDocument.content} />
        </div>
      </div>

      <CommitDialog />
      <VersionHistoryDialog />
    </DocumentProvider>
  );
};
