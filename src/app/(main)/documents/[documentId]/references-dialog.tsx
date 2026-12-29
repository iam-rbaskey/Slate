'use client';

import { BookOpenIcon, BookmarkIcon, ListIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ThemedSelect } from '@/components/ui/themed-select';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import { type CitationItem, type CitationStyle, formatCitationFull, formatCitationInline } from '@/types/page-settings';

import { useDocument } from './document-context';

interface ReferencesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ReferencesDialog = ({ open, onOpenChange }: ReferencesDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const { pageSettings, updatePageSettings } = useDocument();

  const [tab, setTab] = useState<'citations' | 'bookmarks' | 'figures'>('citations');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<CitationItem['type']>('book');
  const [bookmarkName, setBookmarkName] = useState('');

  const citations = pageSettings.citations;
  const style = pageSettings.citationStyle;

  const addCitation = () => {
    if (!title.trim() || !author.trim()) {
      toast.error('Author and title are required.');
      return;
    }
    const next: CitationItem = {
      id: `cit-${Date.now()}`,
      type,
      author: author.trim(),
      year: year.trim(),
      title: title.trim(),
      source: source.trim(),
      url: url.trim() || undefined,
    };
    updatePageSettings({ citations: [...citations, next] });
    setAuthor('');
    setTitle('');
    setSource('');
    setUrl('');
    toast.success('Source added.');
  };

  const insertInline = (item: CitationItem, index: number) => {
    editor
      ?.chain()
      .focus()
      .insertContent(`${formatCitationInline(item, style, index)} `)
      .run();
    onOpenChange(false);
  };

  const insertBibliography = () => {
    if (!editor || citations.length === 0) {
      toast.info('Add at least one source first.');
      return;
    }
    const label = style === 'mla' ? 'Works Cited' : style === 'chicago' ? 'Bibliography' : 'References';
    const items = citations.map((c, idx) => `<p>${formatCitationFull(c, style, idx)}</p>`).join('');
    editor.chain().focus().insertContent(`<h2>${label}</h2>${items}`).run();
    onOpenChange(false);
    toast.success(`Inserted ${label}.`);
  };

  const insertListOfFigures = () => {
    if (!editor) return;
    const figs: string[] = [];
    editor.state.doc.descendants((node) => {
      if ((node.type.name === 'image' || node.type.name === 'imageResize') && node.attrs.caption) {
        figs.push(String(node.attrs.caption));
      } else if (node.type.name === 'chartBlock' && node.attrs.title) {
        figs.push(`Chart: ${String(node.attrs.title)}`);
      }
    });
    if (figs.length === 0) {
      toast.info('Add image captions or charts first.');
      return;
    }
    const listHtml = figs.map((f, idx) => `<li><p>Figure ${idx + 1}: ${f}</p></li>`).join('');
    editor.chain().focus().insertContent(`<h2>List of Figures</h2><ul>${listHtml}</ul>`).run();
    onOpenChange(false);
  };

  const addBookmark = () => {
    if (!editor || !bookmarkName.trim()) {
      toast.error('Select text in the document and enter a bookmark name.');
      return;
    }
    editor.chain().focus().setBookmark(bookmarkName).run();
    setBookmarkName('');
    toast.success('Bookmark added to selected text.');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[82vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpenIcon className="size-4 text-indigo-600" />
            References, Citations & Bookmarks
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-1 border-b pb-2">
          {(['citations', 'bookmarks', 'figures'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium capitalize transition',
                tab === id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100',
              )}
            >
              {id === 'figures' ? 'Figures & TOC' : id}
            </button>
          ))}
        </div>

        {tab === 'citations' && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2">
                <span className="font-medium">Citation style:</span>
                <ThemedSelect
                  ariaLabel="Citation style"
                  value={style}
                  onValueChange={(v) => updatePageSettings({ citationStyle: v as CitationStyle })}
                  className="w-32"
                  options={[
                    { value: 'apa', label: 'APA 7th' },
                    { value: 'mla', label: 'MLA 9th' },
                    { value: 'chicago', label: 'Chicago' },
                  ]}
                />
              </label>

              <Button type="button" size="sm" onClick={insertBibliography} disabled={citations.length === 0}>
                Insert Bibliography
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-md border bg-slate-50 p-3 sm:grid-cols-3">
              <Input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author (e.g. Smith, J.)"
                className="h-8 text-xs"
              />
              <Input value={year} onChange={(e) => setYear(e.target.value)} placeholder="Year" className="h-8 text-xs" />
              <ThemedSelect
                ariaLabel="Source type"
                value={type}
                onValueChange={(v) => setType(v as CitationItem['type'])}
                options={[
                  { value: 'book', label: 'Book' },
                  { value: 'journal', label: 'Journal Article' },
                  { value: 'website', label: 'Website' },
                ]}
              />
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="col-span-2 h-8 text-xs" />
              <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Publisher / Journal" className="h-8 text-xs" />
              <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="URL (optional)" className="col-span-2 h-8 text-xs" />
              <Button type="button" size="sm" className="h-8" onClick={addCitation}>
                <PlusIcon className="mr-1 size-3.5" /> Add source
              </Button>
            </div>

            {citations.length === 0 ? (
              <p className="py-4 text-center text-muted-foreground">No sources added yet.</p>
            ) : (
              <ul className="space-y-2">
                {citations.map((item, idx) => (
                  <li key={item.id} className="flex items-start justify-between gap-2 rounded-md border bg-white p-2.5">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800">{formatCitationFull(item, style, idx)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={() => insertInline(item, idx)}
                      >
                        Cite
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-rose-600"
                        onClick={() => updatePageSettings({ citations: citations.filter((c) => c.id !== item.id) })}
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'bookmarks' && (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">
              Highlight any word or heading in the document, then assign a bookmark ID for internal links.
            </p>
            <div className="flex items-center gap-2">
              <Input
                value={bookmarkName}
                onChange={(e) => setBookmarkName(e.target.value)}
                placeholder="e.g. summary-section"
                className="h-8 text-xs"
              />
              <Button type="button" size="sm" onClick={addBookmark}>
                <BookmarkIcon className="mr-1 size-3.5" /> Set Bookmark
              </Button>
            </div>
          </div>
        )}

        {tab === 'figures' && (
          <div className="space-y-3 text-xs">
            <p className="text-muted-foreground">
              Insert a live Table of Contents or generate a List of Figures from image captions and charts.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  editor?.chain().focus().insertTableOfContents().run();
                  onOpenChange(false);
                }}
              >
                <ListIcon className="mr-1.5 size-3.5" /> Insert Live Table of Contents
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={insertListOfFigures}>
                Insert List of Figures
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
