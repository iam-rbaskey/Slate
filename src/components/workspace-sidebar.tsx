'use client';

import { FileTextIcon, FolderIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, SearchIcon, StarIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import type { WorkspaceView } from '@/app/(main)/(home)/documents-table';
import { FREE_PLAN_MONTHLY_LIMIT } from '@/lib/plans';
import { cn } from '@/lib/utils';

interface WorkspaceSidebarProps {
  activeView: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  activeFolder: string;
  onFolderChange: (folder: string) => void;
  folders: string[];
  monthlyCreatedCount: number;
}

export const WorkspaceSidebar = ({
  activeView,
  onViewChange,
  activeFolder,
  onFolderChange,
  folders,
  monthlyCreatedCount,
}: WorkspaceSidebarProps) => {
  const [collapsed, setCollapsed] = useState(true);

  if (collapsed) {
    return (
      <button
        type="button"
        title="Open workspace sidebar"
        aria-label="Open workspace sidebar"
        onClick={() => setCollapsed(false)}
        className="glass-bar fixed left-3 top-[74px] z-20 hidden items-center gap-1 rounded-[10px] px-2.5 py-2 text-xs font-medium text-[var(--ws-text-secondary)] transition-colors duration-150 hover:border-[#7272AB]/50 hover:text-[var(--ws-text)] md:inline-flex"
      >
        <PanelLeftOpenIcon className="size-3.5" />
      </button>
    );
  }

  const pct = Math.min(100, Math.round((monthlyCreatedCount / FREE_PLAN_MONTHLY_LIMIT) * 100));

  return (
    <aside className="glass-panel fixed bottom-0 left-0 top-16 z-20 hidden w-56 flex-col justify-between border-r p-3 text-[var(--ws-text)] md:flex">
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">Workspace</span>
          <button
            type="button"
            aria-label="Collapse sidebar"
            onClick={() => setCollapsed(true)}
            className="rounded-[8px] p-1 text-[var(--ws-text-muted)] transition-colors duration-150 hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]"
          >
            <PanelLeftCloseIcon className="size-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="flex w-full items-center justify-between rounded-[10px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--ws-text-secondary)] transition-colors duration-150 hover:border-[#7272AB]/50 hover:text-[var(--ws-text)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <SearchIcon className="size-3.5" /> Quick jump
          </span>
          <kbd className="rounded-[6px] border border-[var(--ws-border)] bg-[var(--ws-surface)] px-1.5 py-px text-[10px] text-[var(--ws-text-muted)]">
            ⌘K
          </kbd>
        </button>

        <nav className="space-y-0.5 text-xs">
          <button
            type="button"
            onClick={() => {
              onViewChange('all');
              onFolderChange('');
            }}
            className={cn(
              'flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 font-medium transition-colors duration-150',
              activeView === 'all' && !activeFolder
                ? 'bg-[#7272AB] text-[#FCFCFC]'
                : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]',
            )}
          >
            <FileTextIcon className="size-3.5" /> All Documents
          </button>
          <button
            type="button"
            onClick={() => {
              onViewChange('starred');
              onFolderChange('');
            }}
            className={cn(
              'flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 font-medium transition-colors duration-150',
              activeView === 'starred'
                ? 'bg-[var(--accent-secondary-soft)] text-[#7899D4]'
                : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]',
            )}
          >
            <StarIcon className="size-3.5" /> Starred
          </button>
          <button
            type="button"
            onClick={() => {
              onViewChange('trash');
              onFolderChange('');
            }}
            className={cn(
              'flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 font-medium transition-colors duration-150',
              activeView === 'trash'
                ? 'bg-[var(--accent-secondary-soft)] text-[#7899D4]'
                : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]',
            )}
          >
            <Trash2Icon className="size-3.5" /> Trash
          </button>
        </nav>

        {folders.length > 0 && (
          <div className="space-y-1">
            <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">Folders</span>
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => {
                  onViewChange('all');
                  onFolderChange(folder);
                }}
                className={cn(
                  'flex w-full items-center gap-2 truncate rounded-[10px] px-2.5 py-1.5 text-left text-xs font-medium transition-colors duration-150',
                  activeFolder === folder
                    ? 'bg-[var(--accent-soft)] text-[var(--ws-text)]'
                    : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-hover)]',
                )}
              >
                <FolderIcon className="size-3.5 shrink-0 text-[var(--ws-text-muted)]" />
                <span className="truncate">{folder}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5 rounded-[13px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] p-3 text-[11px]">
        <div className="flex justify-between font-medium text-[var(--ws-text)]">
          <span>Free Plan</span>
          <span>
            {monthlyCreatedCount}/{FREE_PLAN_MONTHLY_LIMIT}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--ws-border)]">
          <div className={cn('h-full rounded-full', pct >= 100 ? 'bg-[#7899D4]' : 'bg-[#7272AB]')} style={{ width: `${pct}%` }} />
        </div>
        <p className="text-[10.5px] leading-snug text-[var(--ws-text-muted)]">All features unlocked. Docs expire after 30 days on Free.</p>
      </div>
    </aside>
  );
};
