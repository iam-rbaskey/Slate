'use client';

import { FilePlus2Icon, FileTextIcon, FolderIcon, StarIcon, Trash2Icon, UploadIcon, XIcon } from 'lucide-react';
import { Outfit } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';

import type { WorkspaceView } from '@/app/(main)/(home)/documents-table';
import { ThemeToggle } from '@/components/theme-toggle';
import { FREE_PLAN_MONTHLY_LIMIT } from '@/lib/plans';
import { cn } from '@/lib/utils';
import type { CustomTemplate } from '@/types/document';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['700'],
});

interface WorkspaceSidebarProps {
  activeView: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  activeFolder: string;
  onFolderChange: (folder: string) => void;
  folders: string[];
  monthlyCreatedCount: number;
  isCreating: boolean;
  onNewDocument: () => void;
  onTriggerImport: () => void;
  myTemplates: CustomTemplate[];
  onTemplateClick: (title: string, content: string) => void;
  onDeleteTemplate: (e: React.MouseEvent, id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: WorkspaceView; label: string; icon: typeof FileTextIcon }[] = [
  { id: 'all', label: 'All documents', icon: FileTextIcon },
  { id: 'starred', label: 'Starred', icon: StarIcon },
  { id: 'trash', label: 'Trash', icon: Trash2Icon },
];

export const WorkspaceSidebar = ({
  activeView,
  onViewChange,
  activeFolder,
  onFolderChange,
  folders,
  monthlyCreatedCount,
  isCreating,
  onNewDocument,
  onTriggerImport,
  myTemplates,
  onTemplateClick,
  onDeleteTemplate,
  mobileOpen,
  onCloseMobile,
}: WorkspaceSidebarProps) => {
  const pct = Math.min(100, Math.round((monthlyCreatedCount / FREE_PLAN_MONTHLY_LIMIT) * 100));
  const atLimit = monthlyCreatedCount >= FREE_PLAN_MONTHLY_LIMIT;

  const handleSelectView = (view: WorkspaceView) => {
    onViewChange(view);
    onFolderChange('');
    onCloseMobile();
  };

  const handleSelectFolder = (folder: string) => {
    onViewChange('all');
    onFolderChange(activeFolder === folder ? '' : folder);
    onCloseMobile();
  };

  const railContent = (
    <div className="flex h-full flex-col justify-between px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(1.125rem+env(safe-area-inset-top))] md:py-5">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
        {/* Brand Identity */}
        <div className="flex items-center justify-between px-1">
          <Link href="/" aria-label="Slate Home" onClick={onCloseMobile} className="group flex items-center gap-2.5">
            <Image
              src="/slate_logo.png"
              alt="Slate Logo"
              width={32}
              height={32}
              className="rounded-[9px] transition-opacity duration-150 group-hover:opacity-85"
              priority
            />
            <div className="flex flex-col leading-none">
              <span className={cn(outfit.className, 'text-[22px] font-bold tracking-tight text-[var(--ws-text)]')}>Slate</span>
              <span className="mt-0.5 text-[10px] font-medium tracking-[0.06em] text-[var(--ws-text-muted)]">By BASKEYS Studio</span>
            </div>
          </Link>

          <button
            type="button"
            aria-label="Close navigation"
            onClick={onCloseMobile}
            className="rounded-[9px] p-1.5 text-[var(--ws-text-muted)] transition-colors hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)] md:hidden"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Primary Actions */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={isCreating}
            onClick={() => {
              onCloseMobile();
              onNewDocument();
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-[11px] bg-[#7272AB] px-3 text-[13.5px] font-medium text-[#FCFCFC] transition-opacity duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-55"
          >
            <FilePlus2Icon className="size-4" />
            <span>New document</span>
          </button>

          <button
            type="button"
            disabled={isCreating}
            onClick={() => {
              onCloseMobile();
              onTriggerImport();
            }}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--ws-border)] bg-transparent px-3 text-[13px] font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:border-[var(--ws-border-strong)] hover:bg-[var(--ws-surface-subtle)] hover:text-[var(--ws-text)] disabled:pointer-events-none disabled:opacity-55"
          >
            <UploadIcon className="size-3.5" />
            <span>Import file</span>
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Document views" className="space-y-0.5">
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ws-text-muted)]">Library</p>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeView === id && !activeFolder;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectView(id)}
                className={cn(
                  'relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--ws-text)]'
                    : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-subtle)] hover:text-[var(--ws-text)]',
                )}
              >
                {isActive && <span aria-hidden="true" className="absolute left-0 top-2 h-5 w-[2.5px] rounded-full bg-[#7272AB]" />}
                <Icon className={cn('size-4 shrink-0', isActive ? 'text-[#7272AB]' : 'text-[var(--ws-text-muted)]')} />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Folders */}
        {folders.length > 0 && (
          <div className="space-y-0.5">
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ws-text-muted)]">Folders</p>
            {folders.map((folder) => {
              const isActive = activeFolder === folder;
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => handleSelectFolder(folder)}
                  className={cn(
                    'relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[13px] font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--ws-text)]'
                      : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-subtle)] hover:text-[var(--ws-text)]',
                  )}
                >
                  {isActive && <span aria-hidden="true" className="absolute left-0 top-2 h-5 w-[2.5px] rounded-full bg-[#7272AB]" />}
                  <FolderIcon className={cn('size-3.5 shrink-0', isActive ? 'text-[#7272AB]' : 'text-[var(--ws-text-muted)]')} />
                  <span className="truncate">{folder}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Saved Custom Templates */}
        {myTemplates.length > 0 && (
          <div className="space-y-0.5">
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--ws-text-muted)]">
              Saved templates
            </p>
            {myTemplates.map((tpl) => (
              <div
                key={tpl.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  onCloseMobile();
                  onTemplateClick(tpl.title.replace(/ Template$/i, ''), tpl.content);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onCloseMobile();
                    onTemplateClick(tpl.title.replace(/ Template$/i, ''), tpl.content);
                  }
                }}
                className="group flex h-8 cursor-pointer items-center justify-between gap-2 rounded-[9px] px-2.5 text-[13px] text-[var(--ws-text-secondary)] transition-colors duration-150 hover:bg-[var(--ws-surface-subtle)] hover:text-[var(--ws-text)]"
              >
                <span className="truncate">{tpl.title}</span>
                <button
                  type="button"
                  aria-label={`Delete ${tpl.title}`}
                  onClick={(e) => onDeleteTemplate(e, tpl.id)}
                  className="shrink-0 opacity-0 transition-opacity hover:text-[#7899D4] focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2Icon className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Minimal Bottom Footer — hairline top separator, zero boxed cards */}
      <div className="mt-5 space-y-4 border-t border-[var(--ws-border)] pt-4">
        <div className="space-y-2 px-1">
          <div className="flex items-baseline justify-between text-[12px]">
            <span className="font-medium text-[var(--ws-text-secondary)]">Monthly usage</span>
            <span className={cn('font-mono text-[11.5px] tabular-nums', atLimit ? 'text-[#7899D4]' : 'text-[var(--ws-text-muted)]')}>
              {monthlyCreatedCount} / {FREE_PLAN_MONTHLY_LIMIT}
            </span>
          </div>
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[var(--ws-border-strong)]">
            <div
              className={cn('h-full rounded-full transition-[width] duration-300', atLimit ? 'bg-[#7899D4]' : 'bg-[#7272AB]')}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--ws-text-muted)]">Free plan · 30-day retention</p>
        </div>

        <div className="flex items-center justify-between px-1">
          <span className="text-[12px] text-[var(--ws-text-muted)]">Theme</span>
          <ThemeToggle compact />
        </div>

        <p className="px-1 text-[10.5px] tracking-wide text-[var(--ws-text-muted)]">
          A Unit of <span className="font-medium text-[var(--ws-text-secondary)]">BASKEYS Studio</span>
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed studio rail */}
      <aside className="glass-panel fixed inset-y-0 left-0 z-30 hidden w-60 border-r md:block">{railContent}</aside>

      {/* Mobile slide-over navigation drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div aria-hidden="true" onClick={onCloseMobile} className="fixed inset-0 bg-[#000000]/45 transition-opacity" />
          <aside className="glass-popover relative z-10 flex h-full w-[272px] max-w-[82vw] flex-col border-r border-[var(--ws-border)]">
            {railContent}
          </aside>
        </div>
      )}
    </>
  );
};
