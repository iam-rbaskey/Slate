'use client';

import { formatDistanceToNow } from 'date-fns';
import { FolderIcon, ImageIcon, PlusIcon, SmileIcon, TagIcon, XIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ThemedSelect } from '@/components/ui/themed-select';
import { computeDocumentStats } from '@/lib/exporters';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import { COVER_PRESETS, type DocStatus, PAGE_ICON_PRESETS } from '@/types/page-settings';

import { useDocument } from './document-context';

const STATUS_BADGES: Record<Exclude<DocStatus, ''>, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] text-[var(--ws-text-secondary)]' },
  review: { label: 'In Review', className: 'border border-[#7899D4]/40 bg-[var(--accent-secondary-soft)] text-[#7899D4]' },
  final: { label: 'Final', className: 'border border-[#7272AB]/40 bg-[var(--accent-soft)] text-[var(--ws-text)]' },
};

export const PageHeaderBanner = () => {
  const editor = useEditorStore((state) => state.editor);
  const version = useEditorStore((state) => state.version);
  const { document: doc, pageSettings, updatePageSettings } = useDocument();
  const [tagDraft, setTagDraft] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);

  const readingMinutes = useMemo(() => {
    void version;
    if (!editor || editor.isDestroyed || !editor.schema) return 0;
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
        <div style={coverStyle} className="group relative h-28 w-full rounded-[16px] shadow-sm">
          <div className="absolute right-2.5 top-2.5 flex gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-7 rounded-[8px] px-2.5 text-[11px]"
              onClick={() => updatePageSettings({ coverPreset: '', coverUrl: '' })}
            >
              Remove cover
            </Button>
          </div>
        </div>
      )}

      {/* Subtle Controls & Properties Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-1.5 text-[13.5px] text-[var(--ws-text-muted)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {pageSettings.pageIcon && (
            <button
              type="button"
              title="Click to clear icon"
              onClick={() => updatePageSettings({ pageIcon: '' })}
              className="mr-1 rounded-[8px] px-1 text-lg leading-none hover:bg-[var(--ws-surface-hover)]"
            >
              {pageSettings.pageIcon}
            </button>
          )}

          {/* Icon Picker */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-[8px] px-2 py-0.5 transition-colors duration-150 hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]"
              >
                <SmileIcon className="size-3" /> {pageSettings.pageIcon ? 'Icon' : 'Add icon'}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="grid grid-cols-8 gap-1 p-2">
              {PAGE_ICON_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => updatePageSettings({ pageIcon: emoji })}
                  className="rounded-[8px] p-1 text-base hover:bg-[var(--ws-surface-hover)]"
                >
                  {emoji}
                </button>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Cover Picker */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-[8px] px-2 py-0.5 transition-colors duration-150 hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]"
              >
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
                      'h-8 rounded-[9px] border border-[var(--ws-border)] text-[10px] font-medium text-[var(--ws-text)]',
                      pageSettings.coverPreset === preset.id && 'ring-2 ring-[#7272AB]',
                    )}
                    style={preset.css ? { background: preset.css } : undefined}
                  >
                    {!preset.css && 'None'}
                  </button>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="text-[var(--ws-border-strong)]">|</span>

          {/* Status Selector */}
          <ThemedSelect
            ariaLabel="Document status"
            value={pageSettings.docStatus}
            onValueChange={(v) => updatePageSettings({ docStatus: v as DocStatus })}
            className={cn(
              'h-6 w-auto min-w-[92px] rounded-[7px] px-2 text-[10.5px] font-medium',
              pageSettings.docStatus
                ? STATUS_BADGES[pageSettings.docStatus].className
                : 'border border-[var(--ws-border)] bg-[var(--control-bg)] text-[var(--ws-text-muted)]',
            )}
            options={[
              { value: '', label: 'No status' },
              { value: 'draft', label: 'Draft' },
              { value: 'review', label: 'In Review' },
              { value: 'final', label: 'Final' },
            ]}
          />

          {doc.folder && (
            <span className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--ws-border)] bg-[var(--ws-surface-subtle)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--ws-text-secondary)]">
              <FolderIcon className="size-2.5" /> {doc.folder}
            </span>
          )}

          {/* Tags */}
          {pageSettings.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-[8px] border border-[#7272AB]/35 bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--ws-text)]"
            >
              <TagIcon className="size-2.5 text-[#7272AB]" />
              {tag}
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={() => updatePageSettings({ tags: pageSettings.tags.filter((t) => t !== tag) })}
                className="opacity-70 hover:text-[#7899D4] hover:opacity-100"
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
              className="h-6 w-24 rounded-[8px] px-2 text-[10.5px]"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowTagInput(true)}
              className="inline-flex items-center gap-0.5 rounded-[8px] px-2 py-0.5 transition-colors duration-150 hover:bg-[var(--ws-surface-hover)] hover:text-[var(--ws-text)]"
            >
              <PlusIcon className="size-2.5" /> Tag
            </button>
          )}
        </div>

        <span className="hidden shrink-0 text-[10.5px] text-[var(--ws-text-muted)] sm:inline">
          Updated {formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })} · {readingMinutes} min read
        </span>
      </div>
    </div>
  );
};
