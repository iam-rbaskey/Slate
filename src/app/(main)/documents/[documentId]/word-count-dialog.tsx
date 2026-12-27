'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { computeDocumentStats } from '@/lib/exporters';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

export const WordCountDialog = () => {
  const editor = useEditorStore((state) => state.editor);
  const { isWordCountOpen, setIsWordCountOpen } = useDocument();

  const plainText = editor?.getText() ?? '';
  const html = editor?.getHTML() ?? '';
  const selectionText =
    editor && editor.state.selection.from !== editor.state.selection.to
      ? editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ')
      : '';

  const stats = computeDocumentStats(plainText, html, selectionText);

  const rows = [
    { label: 'Words', value: stats.words },
    { label: 'Characters (with spaces)', value: stats.characters },
    { label: 'Characters (excluding spaces)', value: stats.charactersNoSpaces },
    { label: 'Paragraphs', value: stats.paragraphs },
    { label: 'Sentences', value: stats.sentences },
    { label: 'Headings', value: stats.headings },
    { label: 'Tables', value: stats.tables },
    { label: 'Images', value: stats.images },
    { label: 'Estimated pages', value: stats.estimatedPages },
    { label: 'Estimated reading time', value: `${stats.readingMinutes} min` },
    { label: 'Estimated speaking time', value: `${stats.speakingMinutes} min` },
  ];

  return (
    <Dialog open={isWordCountOpen} onOpenChange={setIsWordCountOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Word Count & Statistics</DialogTitle>
          <DialogDescription>Detailed breakdown of your document.</DialogDescription>
        </DialogHeader>

        {stats.selectionWords > 0 && (
          <div className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
            Selection: <strong>{stats.selectionWords}</strong> words, <strong>{stats.selectionCharacters}</strong> characters
          </div>
        )}

        <div className="divide-y rounded-md border text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between px-3 py-2">
              <span className="text-muted-foreground">{row.label}</span>
              <span className="font-semibold text-slate-900">{row.value}</span>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button type="button" size="sm" onClick={() => setIsWordCountOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
