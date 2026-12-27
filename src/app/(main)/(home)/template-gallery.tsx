'use client';

import { UploadIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { templates } from '@/constants/templates';
import { ACCEPTED_IMPORT_EXTENSIONS } from '@/lib/code-languages';
import { createDocument } from '@/lib/documents-api';
import { isTiptapDocJson, parseImportedFile } from '@/lib/importers';
import { cn } from '@/lib/utils';

export const TemplateGallery = () => {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onTemplateClick = (title: string, initialContent: string) => {
    setIsCreating(true);

    createDocument({ title, initialContent })
      .then((doc) => router.push(`/documents/${doc.id}`))
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : 'Something went wrong!');
      })
      .finally(() => setIsCreating(false));
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCreating(true);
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
      router.push(`/documents/${created.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import file.');
    } finally {
      setIsCreating(false);
      e.target.value = '';
    }
  };

  return (
    <div className="bg-[#f1f3f4]">
      <div className="mx-auto flex max-w-screen-xl flex-col gap-y-4 px-14 py-6 sm:px-16">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium">Start a new document</h3>

          <div>
            <input ref={fileInputRef} type="file" accept={ACCEPTED_IMPORT_EXTENSIONS} onChange={handleImportFile} className="hidden" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isCreating}
              onClick={() => fileInputRef.current?.click()}
              className="bg-white"
            >
              <UploadIcon className="size-4" />
              Import .json, .md, or code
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
                    style={{
                      backgroundImage: `url(${template.imageUrl})`,
                    }}
                    className="flex size-full flex-col items-center justify-center gap-y-4 rounded-sm border bg-white bg-cover bg-center bg-no-repeat transition hover:border-blue-500 hover:bg-blue-50"
                  />

                  <p className="truncate text-sm font-medium">{template.label}</p>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>

          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </div>
    </div>
  );
};
