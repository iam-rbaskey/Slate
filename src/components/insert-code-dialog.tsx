'use client';

import { Code2Icon, UploadIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ACCEPTED_IMPORT_EXTENSIONS, CODE_LANGUAGES, detectLanguageFromFilename } from '@/lib/code-languages';
import { buildCodeSnippetHtml } from '@/lib/importers';
import { useEditorStore } from '@/store/use-editor-store';

interface InsertCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const InsertCodeDialog = ({ open, onOpenChange }: InsertCodeDialogProps) => {
  const [language, setLanguage] = useState('typescript');
  const [code, setCode] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const detected = detectLanguageFromFilename(file.name);
      setLanguage(detected);
      setCode(detected === 'json' ? formatIfValidJson(text) : text);
    } catch {
      toast.error('Failed to read file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleInsert = () => {
    const editor = useEditorStore.getState().editor;
    if (!editor || !code.trim()) return;

    editor.chain().focus().insertContent(buildCodeSnippetHtml(code, language)).run();
    setCode('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Code2Icon className="size-5 text-indigo-600" />
            Insert Code Snippet
          </DialogTitle>
          <DialogDescription>Paste code, JSON, or Markdown — or load a file directly from disk.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-medium">
              <span>Language</span>
              <select
                aria-label="Snippet language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-md border bg-white px-2.5 py-1 text-xs"
              >
                {CODE_LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <input ref={fileInputRef} type="file" accept={ACCEPTED_IMPORT_EXTENSIONS} onChange={handleFileChange} className="hidden" />
              <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <UploadIcon className="size-3.5" />
                Load from file
              </Button>
            </div>
          </div>

          <textarea
            aria-label="Code snippet content"
            spellCheck={false}
            placeholder="Paste your code snippet or JSON here..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="min-h-[260px] w-full resize-y rounded-md border border-slate-700 bg-slate-950 p-3 font-mono text-[13px] leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleInsert} disabled={!code.trim()}>
            Insert Snippet
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

function formatIfValidJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}
