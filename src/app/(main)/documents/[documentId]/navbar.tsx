'use client';

import {
  BoldIcon,
  Code2Icon,
  FileCodeIcon,
  FileIcon,
  FileJsonIcon,
  FilePenIcon,
  FilePlusIcon,
  FileTextIcon,
  GitCommitHorizontalIcon,
  GlobeIcon,
  HistoryIcon,
  ItalicIcon,
  PrinterIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  StrikethroughIcon,
  TextIcon,
  Trash2Icon,
  UnderlineIcon,
  Undo2Icon,
  UploadIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { BsFilePdf } from 'react-icons/bs';
import { toast } from 'sonner';

import { InsertCodeDialog } from '@/components/insert-code-dialog';
import { RemoveDialog } from '@/components/remove-dialog';
import { RenameDialog } from '@/components/rename-dialog';
import { Button } from '@/components/ui/button';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '@/components/ui/menubar';
import { ACCEPTED_IMPORT_EXTENSIONS } from '@/lib/code-languages';
import { createDocument } from '@/lib/documents-api';
import { htmlToMarkdown, isTiptapDocJson, parseImportedFile } from '@/lib/importers';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';
import { DocumentInput } from './document-input';

function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  return cleaned || 'document';
}

const EditMenuItems = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);

  return (
    <>
      <MenubarItem disabled={!editor?.can().undo()} onClick={() => editor?.commands.undo()}>
        <Undo2Icon className="mr-2 size-4" />
        Undo
        <MenubarShortcut>⌘Z</MenubarShortcut>
      </MenubarItem>

      <MenubarItem disabled={!editor?.can().redo()} onClick={() => editor?.commands.redo()}>
        <Redo2Icon className="mr-2 size-4" />
        Redo
        <MenubarShortcut>⌘⇧Z</MenubarShortcut>
      </MenubarItem>
    </>
  );
};

const FormatMenuItems = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);

  return (
    <>
      <MenubarSub>
        <MenubarSubTrigger>
          <TextIcon className="mr-2 size-4" />
          Text
        </MenubarSubTrigger>

        <MenubarSubContent>
          <MenubarItem disabled={!editor?.can().toggleBold()} onClick={() => editor?.commands.toggleBold()}>
            <BoldIcon className="mr-2 size-4" />
            Bold
            <MenubarShortcut>⌘B</MenubarShortcut>
          </MenubarItem>

          <MenubarItem disabled={!editor?.can().toggleItalic()} onClick={() => editor?.commands.toggleItalic()}>
            <ItalicIcon className="mr-2 size-4" />
            Italic
            <MenubarShortcut>⌘I</MenubarShortcut>
          </MenubarItem>

          <MenubarItem disabled={!editor?.can().toggleUnderline()} onClick={() => editor?.commands.toggleUnderline()}>
            <UnderlineIcon className="mr-2 size-4" />
            Underline
            <MenubarShortcut>⌘U</MenubarShortcut>
          </MenubarItem>

          <MenubarItem disabled={!editor?.can().toggleStrike()} onClick={() => editor?.commands.toggleStrike()}>
            <StrikethroughIcon className="mr-2 size-4" />
            Strikethrough&nbsp;&nbsp;
            <MenubarShortcut>⌘⇧S</MenubarShortcut>
          </MenubarItem>
        </MenubarSubContent>
      </MenubarSub>

      <MenubarItem disabled={!editor?.can().unsetAllMarks()} onClick={() => editor?.commands.unsetAllMarks()}>
        <RemoveFormattingIcon className="mr-2 size-4" />
        Clear formatting
      </MenubarItem>
    </>
  );
};

export const Navbar = () => {
  const router = useRouter();
  const editor = useEditorStore((state) => state.editor);
  const { document: data, setTitleLocal, uncommitted, setIsCommitOpen, setIsHistoryOpen } = useDocument();
  const [isInsertCodeOpen, setIsInsertCodeOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onNewDocument = () => {
    createDocument({
      title: 'Untitled Document',
      initialContent: '',
    })
      .then((doc) => {
        router.push(`/documents/${doc.id}`);
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : 'Something went wrong!');
      });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
      else toast.success(`Imported ${parsed.title}`);
      router.push(`/documents/${created.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import file.');
    } finally {
      e.target.value = '';
    }
  };

  const insertTable = ({ rows, cols }: { rows: number; cols: number }) => {
    editor?.commands.insertTable({ rows, cols, withHeaderRow: false });
  };

  const onDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = fileName;

    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  };

  const baseName = sanitizeFileName(data.title);

  const onSaveJSON = () => {
    if (!editor) return;

    const blob = new Blob([JSON.stringify(editor.getJSON(), null, 2)], {
      type: 'application/json',
    });

    onDownload(blob, `${baseName}.json`);
  };

  const onSaveMarkdown = () => {
    if (!editor) return;

    const blob = new Blob([htmlToMarkdown(editor.getHTML())], {
      type: 'text/markdown',
    });

    onDownload(blob, `${baseName}.md`);
  };

  const onSaveHTML = () => {
    if (!editor) return;

    const blob = new Blob([editor.getHTML()], {
      type: 'text/html',
    });

    onDownload(blob, `${baseName}.html`);
  };

  const onSaveText = () => {
    if (!editor) return;

    const blob = new Blob([editor.getText()], {
      type: 'text/plain',
    });

    onDownload(blob, `${baseName}.txt`);
  };

  return (
    <>
      <input ref={fileInputRef} type="file" accept={ACCEPTED_IMPORT_EXTENSIONS} onChange={handleImportFile} className="hidden" />

      <nav className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/" aria-label="Back to home" className="shrink-0">
            <Image src="/logo.svg" alt="Docs Logo" width={36} height={36} />
          </Link>

          <div className="flex min-w-0 flex-col">
            <DocumentInput />

            <div className="flex">
              <Menubar className="h-auto border-none bg-transparent p-0 shadow-none">
                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">File</MenubarTrigger>

                  <MenubarContent className="print:hidden">
                    <MenubarSub>
                      <MenubarSubTrigger>
                        <FileIcon className="mr-2 size-4" /> Save
                      </MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem onClick={onSaveJSON}>
                          <FileJsonIcon className="mr-2 size-4" />
                          JSON (.json)
                        </MenubarItem>
                        <MenubarItem onClick={onSaveMarkdown}>
                          <FileCodeIcon className="mr-2 size-4" />
                          Markdown (.md)
                        </MenubarItem>
                        <MenubarItem onClick={onSaveHTML}>
                          <GlobeIcon className="mr-2 size-4" />
                          HTML (.html)
                        </MenubarItem>
                        <MenubarItem onClick={() => window.print()}>
                          <BsFilePdf className="mr-2 size-4" />
                          PDF
                        </MenubarItem>
                        <MenubarItem onClick={onSaveText}>
                          <FileTextIcon className="mr-2 size-4" />
                          Text (.txt)
                        </MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>

                    <MenubarItem onClick={() => fileInputRef.current?.click()}>
                      <UploadIcon className="mr-2 size-4" /> Open / Import file...
                    </MenubarItem>

                    <MenubarItem onClick={onNewDocument}>
                      <FilePlusIcon className="mr-2 size-4" /> New Document
                    </MenubarItem>

                    <MenubarSeparator />

                    <MenubarItem onClick={() => setIsCommitOpen(true)}>
                      <GitCommitHorizontalIcon className="mr-2 size-4" /> Commit Version
                    </MenubarItem>

                    <MenubarItem onClick={() => setIsHistoryOpen(true)}>
                      <HistoryIcon className="mr-2 size-4" /> Version History
                    </MenubarItem>

                    <MenubarSeparator />

                    <RenameDialog documentId={data.id} initialTitle={data.title} onRenamed={setTitleLocal}>
                      <MenubarItem onClick={(e) => e.stopPropagation()} onSelect={(e) => e.preventDefault()}>
                        <FilePenIcon className="mr-2 size-4" />
                        Rename
                      </MenubarItem>
                    </RenameDialog>

                    <RemoveDialog documentId={data.id} redirectToHome>
                      <MenubarItem onClick={(e) => e.stopPropagation()} onSelect={(e) => e.preventDefault()}>
                        <Trash2Icon className="mr-2 size-4" />
                        Remove
                      </MenubarItem>
                    </RemoveDialog>

                    <MenubarSeparator />

                    <MenubarItem onClick={() => window.print()}>
                      <PrinterIcon className="mr-2 size-4" />
                      Print <MenubarShortcut>⌘P</MenubarShortcut>
                    </MenubarItem>
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">Edit</MenubarTrigger>

                  <MenubarContent>
                    <EditMenuItems />
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">Insert</MenubarTrigger>

                  <MenubarContent>
                    <MenubarSub>
                      <MenubarSubTrigger>Table</MenubarSubTrigger>

                      <MenubarSubContent>
                        {Array.from({ length: 4 }, (_, i) => i + 1).map((n) => (
                          <MenubarItem key={n} onClick={() => insertTable({ rows: n, cols: n })}>
                            {n} x {n}
                          </MenubarItem>
                        ))}
                      </MenubarSubContent>
                    </MenubarSub>

                    <MenubarItem onClick={() => setIsInsertCodeOpen(true)}>
                      <Code2Icon className="mr-2 size-4" /> Code Snippet
                    </MenubarItem>
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">Format</MenubarTrigger>

                  <MenubarContent>
                    <FormatMenuItems />
                  </MenubarContent>
                </MenubarMenu>
              </Menubar>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setIsCommitOpen(true)} className="h-8 gap-1.5 px-2.5">
            <GitCommitHorizontalIcon className="size-4 text-indigo-600" />
            <span className="hidden sm:inline">Commit</span>
            {uncommitted?.hasChanges && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <span className="text-emerald-700">+{uncommitted.additions}</span>
                <span className="text-rose-700">-{uncommitted.deletions}</span>
              </span>
            )}
          </Button>

          <Button type="button" variant="ghost" size="sm" onClick={() => setIsHistoryOpen(true)} className="h-8 gap-1.5 px-2.5">
            <HistoryIcon className="size-4" />
            <span className="hidden sm:inline">History</span>
            {uncommitted?.versionCount ? (
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                v{uncommitted.versionCount}
              </span>
            ) : null}
          </Button>
        </div>
      </nav>

      <InsertCodeDialog open={isInsertCodeOpen} onOpenChange={setIsInsertCodeOpen} />
    </>
  );
};
