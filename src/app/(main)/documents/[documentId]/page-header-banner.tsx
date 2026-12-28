'use client';

import { formatDistanceToNow } from 'date-fns';
import { FolderIcon, ImageIcon, PlusIcon, SmileIcon, TagIcon, XIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { computeDocumentStats } from '@/lib/exporters';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import { COVER_PRESETS, type DocStatus, PAGE_ICON_PRESETS } from '@/types/page-settings';

import { useDocument } from './document-context';

const STATUS_BADGES: Record<Exclude<DocStatus, ''>, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-slate-100 text-slate-700' },
  review: { label: 'In Review', className: 'bg-amber-100 text-amber-800' },
  final: { label: 'Final', className: 'bg-emerald-100 text-emerald-800' },
};

export const PageHeaderBanner = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { document: doc, pageSettings, updatePageSettings } = useDocument();
  const [tagDraft, setTagDraft] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);

  const readingMinutes = useMemo(() => {
    void version;
    if (!editor) return 0;
    return computeDocumentStats(editor.getText(), editor.getHTML()).readingMinutes;
  }, [editor, version]);

  const activeCover = COVER_PRESETS.find((c) => c.id === pageSettings.coverPreset);
  const coverStyle = pageSettings.coverUrl
    ? { backgroundImage: `url(${pageSettings.coverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : activeCover?.css
      ? { background: activeCover.css }
      : null;

  const addTag = () => {
    const clean = tagDraft.trim();
    if (!clean || pageSettings.tags.includes(clean)) return;
    updatePageSettings({ tags: [...pageSettings.tags, clean] });
    setTagDraft('');
    setShowTagInput(false);
  };

  return (
    <div className="mx-auto mb-2 w-full max-w-[816px] print:hidden">
      {/* Cover Banner */}
      {coverStyle && (
        <div style={coverStyle} className="group relative h-28 w-full rounded-t-lg shadow-sm">
          <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-6 px-2 text-[10px]"
              onClick={() => updatePageSettings({ coverPreset: '', coverUrl: '' })}
            >
              Remove cover
            </Button>
          </div>
        </div>
      )}

      {/* Subtle Controls & Properties Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-1.5 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-1.5">
          {pageSettings.pageIcon && (
            <button
              type="button"
              title="Click to clear icon"
              onClick={() => updatePageSettings({ pageIcon: '' })}
              className="mr-1 rounded px-1 text-lg leading-none hover:bg-slate-200"
            >
              {pageSettings.pageIcon}
            </button>
          )}

          {/* Icon Picker */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button type="button" className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-slate-200/70">
                <SmileIcon className="size-3" /> {pageSettings.pageIcon ? 'Icon' : 'Add icon'}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="grid grid-cols-8 gap-1 p-2">
              {PAGE_ICON_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => updatePageSettings({ pageIcon: emoji })}
                  className="rounded p-1 text-base hover:bg-slate-100"
                >
                  {emoji}
                </button>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Cover Picker */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button type="button" className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-slate-200/70">
                <ImageIcon className="size-3" /> {coverStyle ? 'Cover' : 'Add cover'}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 space-y-2 p-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.id || 'none'}
                    type="button"
                    title={preset.label}
                    onClick={() => updatePageSettings({ coverPreset: preset.id, coverUrl: '' })}
                    className={cn(
                      'h-8 rounded border text-[9px] font-medium',
                      pageSettings.coverPreset === preset.id && 'ring-2 ring-indigo-500',
                    )}
                    style={preset.css ? { background: preset.css } : undefined}
                  >
                    {!preset.css && 'None'}
                  </button>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="text-slate-300">|</span>

          {/* Status Selector */}
          <select
            aria-label="Document status"
            value={pageSettings.docStatus}
            onChange={(e) => updatePageSettings({ docStatus: e.target.value as DocStatus })}
            className={cn(
              'h-5 rounded-full border-none px-2 text-[10px] font-semibold focus:outline-none',
              pageSettings.docStatus ? STATUS_BADGES[pageSettings.docStatus].className : 'bg-slate-100 text-slate-500',
            )}
          >
            <option value="">No status</option>
            <option value="draft">Draft</option>
            <option value="review">In Review</option>
            <option value="final">Final</option>
          </select>

          {doc.folder && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              <FolderIcon className="size-2.5" /> {doc.folder}
            </span>
          )}

          {/* Tags */}
          {pageSettings.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700"
            >
              <TagIcon className="size-2.5" />
              {tag}
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={() => updatePageSettings({ tags: pageSettings.tags.filter((t) => t !== tag) })}
                className="hover:text-rose-600"
              >
                <XIcon className="size-2.5" />
              </button>
            </span>
          ))}

          {showTagInput ? (
            <Input
              autoFocus
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTag();
                if (e.key === 'Escape') setShowTagInput(false);
              }}
              onBlur={() => setShowTagInput(false)}
              placeholder="Add tag..."
              className="h-5 w-24 px-1.5 text-[10px]"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowTagInput(true)}
              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 hover:bg-slate-200/70"
            >
              <PlusIcon className="size-2.5" /> Tag
            </button>
          )}
        </div>

        <span className="hidden shrink-0 text-[10px] text-slate-400 sm:inline">
          Updated {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })} · {readingMinutes} min read
        </span>
      </div>
    </div>
  );
};
