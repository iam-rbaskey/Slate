'use client';

import { UploadIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { QuickSwitcher } from '@/components/quick-switcher';
import { WorkspaceSidebar } from '@/components/workspace-sidebar';
import { useSearchParam } from '@/hooks/use-search-param';
import { ACCEPTED_IMPORT_EXTENSIONS } from '@/lib/code-languages';
import { getDocumentPath } from '@/lib/document-url';
import { createDocument, deleteCustomTemplate, listCustomTemplates, listDocuments } from '@/lib/documents-api';
import { importDocxFile } from '@/lib/docx-io';
import { parseImportedFile } from '@/lib/importers';
import type { CustomTemplate, DocumentSummary, DocumentsListResponse } from '@/types/document';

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
  const [isCreating, setIsCreating] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [myTemplates, setMyTemplates] = useState<CustomTemplate[]>([]);

  const isInitialMountRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void listCustomTemplates().then(setMyTemplates);
  }, []);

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

  const onTemplateClick = useCallback(
    (title: string, initialContent: string) => {
      setIsCreating(true);
      createDocument({ title, initialContent })
        .then((doc) => router.push(getDocumentPath(doc)))
        .catch((error) => toast.error(error instanceof Error ? error.message : 'Something went wrong!'))
        .finally(() => setIsCreating(false));
    },
    [router],
  );

  const importFile = useCallback(
    async (file: File) => {
      setIsCreating(true);
      try {
        if (file.name.toLowerCase().endsWith('.docx')) {
          const imported = await importDocxFile(file);
          const created = await createDocument({ title: imported.title, initialContent: imported.html, kind: 'doc' });
          if (imported.warnings.length > 0) toast.warning(imported.warnings[0]);
          else toast.success(`Imported ${imported.title}.docx`);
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
        toast.error(error instanceof Error ? error.message : 'Failed to import file.');
      } finally {
        setIsCreating(false);
      }
    },
    [router],
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void importFile(file);
  };

  const handleDeleteTemplate = useCallback(async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteCustomTemplate(id);
      setMyTemplates((prev) => prev.filter((t) => t.id !== id));
      toast.success('Template deleted.');
    } catch {
      toast.error('Failed to delete template.');
    }
  }, []);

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

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void importFile(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="workspace-ambient relative flex min-h-[100dvh] text-[var(--ws-text)] transition-colors duration-200"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={`${ACCEPTED_IMPORT_EXTENSIONS},.docx`}
        onChange={handleFileInputChange}
        className="hidden"
      />

      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/45">
          <div className="glass-popover flex flex-col items-center gap-2 rounded-[16px] border border-dashed border-[#7272AB] px-8 py-6">
            <UploadIcon className="size-6 text-[#7272AB]" />
            <p className="text-[13.5px] font-medium text-[var(--ws-text)]">Drop a .docx, .json, .md, or code file to import</p>
          </div>
        </div>
      )}

      <WorkspaceSidebar
        activeView={activeView}
        onViewChange={setActiveView}
        activeFolder={activeFolder}
        onFolderChange={setActiveFolder}
        folders={folders}
        monthlyCreatedCount={monthlyCreatedCount}
        isCreating={isCreating}
        onNewDocument={() => onTemplateClick('Blank Document', '')}
        onTriggerImport={() => fileInputRef.current?.click()}
        myTemplates={myTemplates}
        onTemplateClick={onTemplateClick}
        onDeleteTemplate={(e, id) => void handleDeleteTemplate(e, id)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <QuickSwitcher />

      {/* Main open workspace canvas shifted right of fixed desktop rail */}
      <div className="flex min-w-0 flex-1 flex-col md:pl-60">
        <Navbar activeView={activeView} activeFolder={activeFolder} searchQuery={search} onOpenMobileNav={() => setMobileNavOpen(true)} />

        <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-9 px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:pt-7 lg:px-10">
          {activeView === 'all' && !activeFolder && !search && (
            <TemplateGallery isCreating={isCreating} onTemplateClick={onTemplateClick} />
          )}

          <DocumentsTable
            documents={documents}
            loadMore={loadMore}
            status={status}
            onChanged={handleChanged}
            activeView={activeView}
            onViewChange={setActiveView}
            activeFolder={activeFolder}
            onFolderChange={setActiveFolder}
          />
        </main>
      </div>
    </div>
  );
};
