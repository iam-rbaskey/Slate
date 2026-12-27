'use client';

import { UploadIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useSearchParam } from '@/hooks/use-search-param';
import { createDocument, listDocuments } from '@/lib/documents-api';
import { isTiptapDocJson, parseImportedFile } from '@/lib/importers';
import type { DocumentSummary, DocumentsListResponse } from '@/types/document';

import { DocumentsTable, type DocumentsTableStatus } from './documents-table';
import { Navbar } from './navbar';
import { TemplateGallery } from './template-gallery';

const PAGE_SIZE = 5;

interface HomeClientProps {
  initialData: DocumentsListResponse;
  initialSearch: string;
}

export const HomeClient = ({ initialData, initialSearch }: HomeClientProps) => {
  const router = useRouter();
  const [search] = useSearchParam();
  const [documents, setDocuments] = useState<DocumentSummary[]>(initialData.items);
  const [nextOffset, setNextOffset] = useState<number | null>(initialData.nextOffset);
  const [status, setStatus] = useState<DocumentsTableStatus>(initialData.hasMore ? 'canLoadMore' : 'exhausted');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Skip the first client fetch when SSR already loaded matching data.
  const isInitialMountRef = useRef(true);

  const fetchFirstPage = useCallback(async (query: string) => {
    setStatus('loading');
    try {
      const response = await listDocuments({ search: query, offset: 0, limit: PAGE_SIZE });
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
      if (search === initialSearch) return;
    }
    void fetchFirstPage(search);
  }, [search, initialSearch, fetchFirstPage]);

  const loadMore = useCallback(async () => {
    if (nextOffset === null || status !== 'canLoadMore') return;

    setStatus('loadingMore');
    try {
      const response = await listDocuments({ search, offset: nextOffset, limit: PAGE_SIZE });
      setDocuments((prev) => [...prev, ...response.items]);
      setNextOffset(response.nextOffset);
      setStatus(response.hasMore ? 'canLoadMore' : 'exhausted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load more documents.');
      setStatus('canLoadMore');
    }
  }, [nextOffset, search, status]);

  const handleChanged = useCallback(() => {
    void fetchFirstPage(search);
  }, [fetchFirstPage, search]);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    try {
      const rawText = await file.text();
      const parsed = parseImportedFile(file.name, rawText);
      let jsonSnapshot = '';

      if (parsed.kind === 'json') {
        try {
          const obj: unknown = JSON.parse(rawText);
          if (isTiptapDocJson(obj)) {
            jsonSnapshot = JSON.stringify(obj, null, 2);
          }
        } catch {
          // warning already attached
        }
      }

      const created = await createDocument({
        title: parsed.title,
        initialContent: parsed.contentHtml,
        kind: parsed.kind,
        language: parsed.language,
        jsonSnapshot,
      });

      if (parsed.warning) toast.warning(parsed.warning);
      else toast.success(`Imported ${parsed.title}`);
      router.push(`/documents/${created.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import dropped file.');
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={(e) => void handleDrop(e)}
      className="relative flex min-h-screen flex-col"
    >
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-indigo-600/10 backdrop-blur-[1px]">
          <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-indigo-600 bg-white px-8 py-6 shadow-lg">
            <UploadIcon className="size-8 text-indigo-600" />
            <p className="text-sm font-semibold text-indigo-900">Drop a .json, .md, or code file to import</p>
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 top-0 z-10 h-16 bg-white px-4 py-3 sm:p-4">
        <Navbar />
      </div>

      <div className="mt-16">
        <TemplateGallery />

        <DocumentsTable documents={documents} loadMore={loadMore} status={status} onChanged={handleChanged} />
      </div>
    </div>
  );
};
