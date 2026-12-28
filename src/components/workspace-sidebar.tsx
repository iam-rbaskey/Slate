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
        className="fixed left-3 top-[74px] z-20 hidden items-center gap-1 rounded-md border bg-white/95 px-2 py-1.5 text-xs font-medium text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 md:inline-flex"
      >
        <PanelLeftOpenIcon className="size-3.5" />
      </button>
    );
  }

  const pct = Math.min(100, Math.round((monthlyCreatedCount / FREE_PLAN_MONTHLY_LIMIT) * 100));

  return (
    <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-56 flex-col justify-between border-r bg-white p-3 dark:border-slate-800 dark:bg-slate-900 md:flex">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Workspace</span>
          <button
            type="button"
            aria-label="Collapse sidebar"
            onClick={() => setCollapsed(true)}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <PanelLeftCloseIcon className="size-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="flex w-full items-center justify-between rounded-md border bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
        >
          <span className="inline-flex items-center gap-1.5">
            <SearchIcon className="size-3.5" /> Quick jump
          </span>
          <kbd className="rounded border bg-white px-1 text-[10px] dark:bg-slate-900">⌘K</kbd>
        </button>

        <nav className="space-y-0.5 text-xs">
          <button
            type="button"
            onClick={() => {
              onViewChange('all');
              onFolderChange('');
            }}
            className={cn(
              'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 font-medium',
              activeView === 'all' && !activeFolder
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800',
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
              'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 font-medium',
              activeView === 'starred'
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800',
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
              'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 font-medium',
              activeView === 'trash' ? 'bg-rose-50 text-rose-700' : 'hover:bg-slate-100 dark:hover:bg-slate-800',
            )}
          >
            <Trash2Icon className="size-3.5" /> Trash
          </button>
        </nav>

        {folders.length > 0 && (
          <div className="space-y-1">
            <span className="px-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Folders</span>
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => {
                  onViewChange('all');
                  onFolderChange(folder);
                }}
                className={cn(
                  'flex w-full items-center gap-2 truncate rounded-md px-2.5 py-1.5 text-left text-xs font-medium',
                  activeFolder === folder ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-100',
                )}
              >
                <FolderIcon className="size-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{folder}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5 rounded-md border bg-slate-50 p-2.5 text-[11px] dark:border-slate-700 dark:bg-slate-800">
        <div className="flex justify-between font-medium">
          <span>Free Plan</span>
          <span>
            {monthlyCreatedCount}/{FREE_PLAN_MONTHLY_LIMIT}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div className={cn('h-full rounded-full', pct >= 100 ? 'bg-rose-500' : 'bg-indigo-600')} style={{ width: `${pct}%` }} />
        </div>
        <p className="text-[10px] text-slate-500">All features unlocked. Docs expire after 30 days on Free.</p>
      </div>
    </aside>
  );
};
