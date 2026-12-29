'use client';

import { Trash2Icon, UploadIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { templates } from '@/constants/templates';
import { ACCEPTED_IMPORT_EXTENSIONS } from '@/lib/code-languages';
import { getDocumentPath } from '@/lib/document-url';
import { createDocument, deleteCustomTemplate, listCustomTemplates } from '@/lib/documents-api';
import { importDocxFile } from '@/lib/docx-io';
import { parseImportedFile } from '@/lib/importers';
import { cn } from '@/lib/utils';
import type { CustomTemplate } from '@/types/document';

export const TemplateGallery = () => {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [myTemplates, setMyTemplates] = useState<CustomTemplate[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void listCustomTemplates().then(setMyTemplates);
  }, []);

  const onTemplateClick = (title: string, initialContent: string) => {
    setIsCreating(true);
    createDocument({ title, initialContent })
      .then((doc) => router.push(getDocumentPath(doc)))
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Something went wrong!'))
      .finally(() => setIsCreating(false));
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
      router.push(getDocumentPath(created));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import file.');
    } finally {
      setIsCreating(false);
      e.target.value = '';
    }
  };

  const handleDeleteTemplate = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteCustomTemplate(id);
      setMyTemplates((prev) => prev.filter((t) => t.id !== id));
      toast.success('Template deleted.');
    } catch {
      toast.error('Failed to delete template.');
    }
  };

  return (
    <div className="border-b border-[var(--ws-border)] bg-[var(--ws-surface-subtle)]">
      <div className="mx-auto flex max-w-screen-xl flex-col gap-y-4 px-4 py-5 sm:px-14 sm:py-6 md:px-16">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">Start a new document</h3>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept={`${ACCEPTED_IMPORT_EXTENSIONS},.docx`}
              onChange={handleImportFile}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isCreating}
              onClick={() => fileInputRef.current?.click()}
              className="h-8 rounded-[10px] border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)] hover:border-[#7272AB]/60 hover:bg-[var(--accent-soft)] hover:text-[var(--ws-text)]"
            >
              <UploadIcon className="size-3.5" />
              <span className="sm:hidden">Import file</span>
              <span className="hidden sm:inline">Import .docx, .json, .md, or code</span>
            </Button>
          </div>
        </div>

        <Carousel>
          <CarouselContent className="-ml-4">
            {templates.map((template) => (
              <CarouselItem
                key={template.id}
                className="basis-1/2 pl-4 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6 2xl:basis-[14.285714%]"
              >
                <div className={cn('flex aspect-[3/4] flex-col gap-y-2.5', isCreating && 'pointer-events-none opacity-50')}>
                  <button
                    type="button"
                    disabled={isCreating}
                    aria-label={template.label}
                    title={template.label}
                    onClick={() => onTemplateClick(template.label, template.initialContent)}
                    style={{ backgroundImage: `url(${template.imageUrl})` }}
                    className="flex size-full flex-col items-center justify-center gap-y-4 rounded-[12px] border border-[var(--ws-border)] bg-[#FCFCFC] bg-cover bg-center bg-no-repeat shadow-sm transition-[border-color,box-shadow] duration-150 hover:border-[#7272AB] hover:ring-2 hover:ring-[#7272AB]/30"
                  />
                  <p className="truncate text-xs font-medium text-[var(--ws-text-secondary)]">{template.label}</p>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden rounded-[10px] border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text)] hover:bg-[var(--ws-surface-hover)] sm:flex" />
          <CarouselNext className="hidden rounded-[10px] border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text)] hover:bg-[var(--ws-surface-hover)] sm:flex" />
        </Carousel>

        {myTemplates.length > 0 && (
          <div className="pt-2">
            <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">My Templates</h4>
            <div className="flex flex-wrap gap-2">
              {myTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onTemplateClick(tpl.title.replace(/ Template$/i, ''), tpl.content)}
                  onKeyDown={(e) => e.key === 'Enter' && onTemplateClick(tpl.title.replace(/ Template$/i, ''), tpl.content)}
                  className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ws-text)] transition-colors duration-150 hover:border-[#7272AB]/60"
                >
                  <span>{tpl.title}</span>
                  <button
                    type="button"
                    aria-label="Delete template"
                    onClick={(e) => void handleDeleteTemplate(e, tpl.id)}
                    className="text-[var(--ws-text-muted)] hover:text-[#7899D4]"
                  >
                    <Trash2Icon className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
