'use client';

import { UploadIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { QuickSwitcher } from '@/components/quick-switcher';
import { WorkspaceSidebar } from '@/components/workspace-sidebar';
import { useSearchParam } from '@/hooks/use-search-param';
import { getDocumentPath } from '@/lib/document-url';
import { createDocument, listDocuments } from '@/lib/documents-api';
import { importDocxFile } from '@/lib/docx-io';
import { parseImportedFile } from '@/lib/importers';
import type { DocumentSummary, DocumentsListResponse } from '@/types/document';

import { DocumentsTable, type DocumentsTableStatus, type WorkspaceView } from './documents-table';
import { Navbar } from './navbar';
import { TemplateGallery } from './template-gallery';

const PAGE_SIZE = 5;

interface HomeClientProps {
  initialData: DocumentsListResponse;
  initialSearch: string;
  monthlyCreatedCount: number;
}

export const HomeClient = ({ initialData, initialSearch, monthlyCreatedCount }: HomeClientProps) => {
  const router = useRouter();
  const [search] = useSearchParam();
  const [documents, setDocuments] = useState<DocumentSummary[]>(initialData.items);
  const [nextOffset, setNextOffset] = useState<number | null>(initialData.nextOffset);
  const [status, setStatus] = useState<DocumentsTableStatus>(initialData.hasMore ? 'canLoadMore' : 'exhausted');
  const [activeView, setActiveView] = useState<WorkspaceView>('all');
  const [activeFolder, setActiveFolder] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const isInitialMountRef = useRef(true);

  const fetchFirstPage = useCallback(async (query: string, view: WorkspaceView, folder: string) => {
    setStatus('loading');
    try {
      const response = await listDocuments({ search: query, offset: 0, limit: PAGE_SIZE, view, folder });
      setDocuments(response.items);
      setNextOffset(response.nextOffset);
      setStatus(response.hasMore ? 'canLoadMore' : 'exhausted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load documents.');
      setDocuments([]);
      setNextOffset(null);
      setStatus('exhausted');
    }
  }, []);

  useEffect(() => {
    setDocuments(initialData.items);
    setNextOffset(initialData.nextOffset);
    setStatus(initialData.hasMore ? 'canLoadMore' : 'exhausted');
  }, [initialData]);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      if (search === initialSearch && activeView === 'all' && !activeFolder) return;
    }
    void fetchFirstPage(search, activeView, activeFolder);
  }, [search, initialSearch, activeView, activeFolder, fetchFirstPage]);

  const loadMore = useCallback(async () => {
    if (nextOffset === null || status !== 'canLoadMore') return;

    setStatus('loadingMore');
    try {
      const response = await listDocuments({ search, offset: nextOffset, limit: PAGE_SIZE, view: activeView, folder: activeFolder });
      setDocuments((prev) => [...prev, ...response.items]);
      setNextOffset(response.nextOffset);
      setStatus(response.hasMore ? 'canLoadMore' : 'exhausted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load more documents.');
      setStatus('canLoadMore');
    }
  }, [nextOffset, search, status, activeView, activeFolder]);

  const handleChanged = useCallback(() => {
    void fetchFirstPage(search, activeView, activeFolder);
  }, [fetchFirstPage, search, activeView, activeFolder]);

  const folders = useMemo(() => {
    const set = new Set<string>();
    for (const d of documents) {
      if (d.folder) set.add(d.folder);
    }
    if (activeFolder) set.add(activeFolder);
    return [...set].sort();
  }, [documents, activeFolder]);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) setIsDraggingFile(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    try {
      if (file.name.toLowerCase().endsWith('.docx')) {
        const imported = await importDocxFile(file);
        const created = await createDocument({ title: imported.title, initialContent: imported.html, kind: 'doc' });
        toast.success(`Imported ${imported.title}.docx`);
        router.push(getDocumentPath(created));
        return;
      }

      const rawText = await file.text();
      const parsed = parseImportedFile(file.name, rawText);
      const created = await createDocument({
        title: parsed.title,
        initialContent: parsed.contentHtml,
        kind: parsed.kind,
        language: parsed.language,
      });

      if (parsed.warning) toast.warning(parsed.warning);
      else toast.success(`Imported ${parsed.title}`);
      router.push(getDocumentPath(created));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import dropped file.');
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={(e) => void handleDrop(e)}
      className="workspace-ambient relative flex min-h-[100dvh] flex-col text-[var(--ws-text)] transition-colors duration-200"
    >
      <h1 className="sr-only">Slate — Online Document Editor with Version History and Offline Writing by BASKEYS Studio</h1>

      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/45">
          <div className="glass-popover flex flex-col items-center gap-2 rounded-[18px] border border-dashed border-[#7272AB] px-8 py-6">
            <UploadIcon className="size-7 text-[#7272AB]" />
            <p className="text-sm font-medium text-[var(--ws-text)]">Drop a .docx, .json, .md, or code file to import</p>
          </div>
        </div>
      )}

      <div className="glass-chrome fixed inset-x-0 top-0 z-20 min-h-16 border-b border-[var(--ws-border)] px-3 pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] sm:px-6 sm:py-3">
        <Navbar />
      </div>

      <WorkspaceSidebar
        activeView={activeView}
        onViewChange={setActiveView}
        activeFolder={activeFolder}
        onFolderChange={setActiveFolder}
        folders={folders}
        monthlyCreatedCount={monthlyCreatedCount}
      />

      <QuickSwitcher />

      <div className="pt-[calc(4rem+env(safe-area-inset-top))]">
        <TemplateGallery />

        <DocumentsTable
          documents={documents}
          loadMore={loadMore}
          status={status}
          onChanged={handleChanged}
          monthlyCreatedCount={monthlyCreatedCount}
          activeView={activeView}
          onViewChange={setActiveView}
          activeFolder={activeFolder}
          onFolderChange={setActiveFolder}
        />
      </div>
    </div>
  );
};
