'use client';

import { PlusIcon } from 'lucide-react';

import { templates } from '@/constants/templates';
import { cn } from '@/lib/utils';

interface TemplateGalleryProps {
  isCreating: boolean;
  onTemplateClick: (title: string, initialContent: string) => void;
}

const TemplateWireframe = ({ id }: { id: string }) => {
  if (id === 'blank') {
    return (
      <div className="relative flex size-full items-center justify-center bg-[#FCFCFC] dark:bg-[#2F2F2F]/45">
        <div className="flex size-9 items-center justify-center rounded-full border border-dashed border-[#2F2F2F]/25 text-[var(--ws-text-muted)] transition-colors duration-150 group-hover:border-[#7272AB] group-hover:text-[#7272AB] dark:border-[#FCFCFC]/20">
          <PlusIcon className="size-4" />
        </div>
      </div>
    );
  }

  if (id === 'software-proposal') {
    return (
      <div className="relative size-full overflow-hidden bg-[#FCFCFC] p-3.5 dark:bg-[#2F2F2F]/45">
        <div aria-hidden="true" className="absolute -right-5 -top-5 size-16 rounded-full bg-[#7272AB]/20" />
        <div className="mb-3 h-[3px] w-7 rounded-full bg-[#7272AB]" />
        <div className="space-y-1.5">
          <div className="h-2 w-4/5 rounded-[2px] bg-[#2F2F2F]/80 dark:bg-[#FCFCFC]/80" />
          <div className="h-2 w-3/5 rounded-[2px] bg-[#2F2F2F]/65 dark:bg-[#FCFCFC]/65" />
        </div>
        <div className="mt-4 space-y-1.5">
          <div className="h-1 w-full rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="h-1 w-5/6 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="bg-[#2F2F2F]/12 dark:bg-[#FCFCFC]/12 h-1 w-2/3 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'project-proposal') {
    return (
      <div className="flex size-full flex-col bg-[#FCFCFC] p-3.5 dark:bg-[#2F2F2F]/45">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="h-1.5 w-8 rounded-full bg-[#7899D4]/80" />
          <div className="h-1 w-6 rounded-full bg-[#2F2F2F]/20 dark:bg-[#FCFCFC]/20" />
        </div>
        <div className="h-2 w-3/4 rounded-[2px] bg-[#2F2F2F]/80 dark:bg-[#FCFCFC]/80" />
        <div className="mt-3 grid flex-1 grid-cols-2 gap-1.5">
          <div className="rounded-[4px] bg-[#2F2F2F]/[0.06] p-1.5 dark:bg-[#FCFCFC]/[0.06]">
            <div className="h-1 w-3/4 rounded-full bg-[#2F2F2F]/25 dark:bg-[#FCFCFC]/25" />
            <div className="mt-1 h-1 w-1/2 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          </div>
          <div className="rounded-[4px] bg-[#2F2F2F]/[0.06] p-1.5 dark:bg-[#FCFCFC]/[0.06]">
            <div className="h-1 w-2/3 rounded-full bg-[#2F2F2F]/25 dark:bg-[#FCFCFC]/25" />
            <div className="mt-1 h-1 w-4/5 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'business-letter') {
    return (
      <div className="flex size-full flex-col bg-[#FCFCFC] p-3.5 dark:bg-[#2F2F2F]/45">
        <div className="ml-auto space-y-1">
          <div className="h-1 w-12 rounded-full bg-[#2F2F2F]/40 dark:bg-[#FCFCFC]/40" />
          <div className="ml-auto h-1 w-8 rounded-full bg-[#2F2F2F]/20 dark:bg-[#FCFCFC]/20" />
        </div>
        <div className="mt-3 h-1 w-10 rounded-full bg-[#7272AB]/75" />
        <div className="mt-2.5 space-y-1.5">
          <div className="h-1 w-full rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="h-1 w-[92%] rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="bg-[#2F2F2F]/12 dark:bg-[#FCFCFC]/12 h-1 w-4/5 rounded-full" />
        </div>
        <div className="mt-auto h-px w-10 bg-[#2F2F2F]/35 dark:bg-[#FCFCFC]/35" />
      </div>
    );
  }

  if (id === 'resume') {
    return (
      <div className="grid size-full grid-cols-[34%_1fr] overflow-hidden bg-[#FCFCFC] dark:bg-[#2F2F2F]/45">
        <div className="flex flex-col gap-1.5 bg-[#2F2F2F]/[0.06] p-2.5 dark:bg-[#FCFCFC]/[0.05]">
          <div className="size-4 rounded-full bg-[#7272AB]/60" />
          <div className="mt-1 h-1 w-full rounded-full bg-[#2F2F2F]/25 dark:bg-[#FCFCFC]/25" />
          <div className="h-1 w-3/4 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="mt-1.5 h-1 w-4/5 rounded-full bg-[#2F2F2F]/20 dark:bg-[#FCFCFC]/20" />
          <div className="h-1 w-3/5 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
        </div>
        <div className="flex flex-col gap-1.5 p-2.5">
          <div className="h-2 w-4/5 rounded-[2px] bg-[#2F2F2F]/80 dark:bg-[#FCFCFC]/80" />
          <div className="h-1 w-1/2 rounded-full bg-[#7272AB]/70" />
          <div className="mt-1.5 h-1 w-full rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="h-1 w-11/12 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="bg-[#2F2F2F]/12 dark:bg-[#FCFCFC]/12 h-1 w-3/4 rounded-full" />
        </div>
      </div>
    );
  }

  if (id === 'cover-letter') {
    return (
      <div className="flex size-full flex-col bg-[#FCFCFC] p-3.5 dark:bg-[#2F2F2F]/45">
        <div className="flex flex-col items-center gap-1 border-b border-[#7899D4]/35 pb-2">
          <div className="h-1.5 w-14 rounded-full bg-[#2F2F2F]/75 dark:bg-[#FCFCFC]/75" />
          <div className="h-1 w-9 rounded-full bg-[#2F2F2F]/20 dark:bg-[#FCFCFC]/20" />
        </div>
        <div className="mt-3 space-y-1.5">
          <div className="h-1 w-full rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="h-1 w-11/12 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
          <div className="bg-[#2F2F2F]/12 dark:bg-[#FCFCFC]/12 h-1 w-4/5 rounded-full" />
        </div>
        <div className="mt-auto h-1 w-9 rounded-full bg-[#7899D4]/70" />
      </div>
    );
  }

  // letter
  return (
    <div className="flex size-full flex-col bg-[#FCFCFC] p-3.5 dark:bg-[#2F2F2F]/45">
      <div className="h-px w-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
      <div className="mt-3 h-1 w-8 rounded-full bg-[#2F2F2F]/35 dark:bg-[#FCFCFC]/35" />
      <div className="mt-2.5 space-y-1.5">
        <div className="h-1 w-full rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
        <div className="h-1 w-5/6 rounded-full bg-[#2F2F2F]/15 dark:bg-[#FCFCFC]/15" />
        <div className="bg-[#2F2F2F]/12 dark:bg-[#FCFCFC]/12 h-1 w-11/12 rounded-full" />
      </div>
      <div className="mt-auto h-1 w-10 rounded-full bg-[#2F2F2F]/30 dark:bg-[#FCFCFC]/30" />
    </div>
  );
};

export const TemplateGallery = ({ isCreating, onTemplateClick }: TemplateGalleryProps) => {
  return (
    <section aria-label="Templates" className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--ws-text-muted)]">Start new</h2>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:-mx-0 sm:px-0">
        {templates.map((template) => (
          <button
            key={template.id}
            type="button"
            disabled={isCreating}
            onClick={() => onTemplateClick(template.label, template.initialContent)}
            className={cn(
              'group flex w-[142px] shrink-0 flex-col gap-2 text-left transition-opacity duration-150 sm:w-[148px]',
              isCreating && 'pointer-events-none opacity-50',
            )}
          >
            <div className="h-[104px] w-full overflow-hidden rounded-[11px] border border-[var(--ws-border)] transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[#7272AB]/60 group-hover:shadow-md">
              <TemplateWireframe id={template.id} />
            </div>
            <span className="truncate px-0.5 text-[12.5px] font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 group-hover:text-[var(--ws-text)]">
              {template.id === 'blank' ? 'Blank' : template.label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
