'use client';

import {
  BoldIcon,
  CalendarIcon,
  CheckIcon,
  ClipboardIcon,
  Code2Icon,
  CopyIcon,
  FileCodeIcon,
  FileIcon,
  FileJsonIcon,
  FilePenIcon,
  FilePlus2Icon,
  FilePlusIcon,
  FileTextIcon,
  GlobeIcon,
  HistoryIcon,
  ItalicIcon,
  KeyboardIcon,
  ListTreeIcon,
  OmegaIcon,
  PrinterIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  ScissorsIcon,
  SearchIcon,
  Settings2Icon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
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
import { htmlToRtf } from '@/lib/exporters';
import { htmlToMarkdown, isTiptapDocJson, parseImportedFile } from '@/lib/importers';
import { type TextCaseMode, transformTextCase } from '@/lib/text-case';
import { useEditorStore } from '@/store/use-editor-store';
import { COVER_PAGES } from '@/types/page-settings';

import { useDocument } from './document-context';
import { DocumentInput } from './document-input';

function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  return cleaned || 'document';
}

const EditMenuItems = ({ onFind }: { onFind: () => void }) => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);

  const handleCut = async () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) return;
    const text = editor.state.doc.textBetween(from, to, '\n');
    try {
      await navigator.clipboard.writeText(text);
      editor.chain().focus().deleteSelection().run();
    } catch {
      toast.error('Clipboard access denied.');
    }
  };

  const handleCopy = async () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) return;
    try {
      await navigator.clipboard.writeText(editor.state.doc.textBetween(from, to, '\n'));
    } catch {
      toast.error('Clipboard access denied.');
    }
  };

  const handlePastePlain = async () => {
    if (!editor) return;
    try {
      const text = await navigator.clipboard.readText();
      if (text) editor.chain().focus().insertContent(text).run();
    } catch {
      toast.error('Clipboard read denied — try ⌘⇧V.');
    }
  };

  return (
    <>
      <MenubarItem disabled={!editor?.can().undo()} onClick={() => editor?.commands.undo()}>
        <Undo2Icon className="mr-2 size-4" />
        Undo <MenubarShortcut>⌘Z</MenubarShortcut>
      </MenubarItem>

      <MenubarItem disabled={!editor?.can().redo()} onClick={() => editor?.commands.redo()}>
        <Redo2Icon className="mr-2 size-4" />
        Redo <MenubarShortcut>⌘⇧Z</MenubarShortcut>
      </MenubarItem>

      <MenubarSeparator />

      <MenubarItem onClick={() => void handleCut()}>
        <ScissorsIcon className="mr-2 size-4" />
        Cut <MenubarShortcut>⌘X</MenubarShortcut>
      </MenubarItem>

      <MenubarItem onClick={() => void handleCopy()}>
        <CopyIcon className="mr-2 size-4" />
        Copy <MenubarShortcut>⌘C</MenubarShortcut>
      </MenubarItem>

      <MenubarItem onClick={() => void handlePastePlain()}>
        <ClipboardIcon className="mr-2 size-4" />
        Paste as plain text
      </MenubarItem>

      <MenubarItem onClick={() => editor?.chain().focus().selectAll().run()}>
        Select all <MenubarShortcut>⌘A</MenubarShortcut>
      </MenubarItem>

      <MenubarSeparator />

      <MenubarItem onClick={onFind}>
        <SearchIcon className="mr-2 size-4" />
        Find & Replace <MenubarShortcut>⌘F</MenubarShortcut>
      </MenubarItem>
    </>
  );
};

const FormatMenuItems = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);

  const applyCase = (mode: TextCaseMode) => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) {
      toast.info('Select text first to change case.');
      return;
    }
    const text = editor.state.doc.textBetween(from, to, '\n');
    editor.chain().focus().insertContentAt({ from, to }, transformTextCase(text, mode)).run();
  };

  return (
    <>
      <MenubarSub>
        <MenubarSubTrigger>
          <TextIcon className="mr-2 size-4" />
          Text
        </MenubarSubTrigger>

        <MenubarSubContent>
          <MenubarItem disabled={!editor?.can().toggleBold()} onClick={() => editor?.commands.toggleBold()}>
            <BoldIcon className="mr-2 size-4" /> Bold <MenubarShortcut>⌘B</MenubarShortcut>
          </MenubarItem>
          <MenubarItem disabled={!editor?.can().toggleItalic()} onClick={() => editor?.commands.toggleItalic()}>
            <ItalicIcon className="mr-2 size-4" /> Italic <MenubarShortcut>⌘I</MenubarShortcut>
          </MenubarItem>
          <MenubarItem disabled={!editor?.can().toggleUnderline()} onClick={() => editor?.commands.toggleUnderline()}>
            <UnderlineIcon className="mr-2 size-4" /> Underline <MenubarShortcut>⌘U</MenubarShortcut>
          </MenubarItem>
          <MenubarItem disabled={!editor?.can().toggleStrike()} onClick={() => editor?.commands.toggleStrike()}>
            <StrikethroughIcon className="mr-2 size-4" /> Strikethrough <MenubarShortcut>⌘⇧S</MenubarShortcut>
          </MenubarItem>
          <MenubarItem onClick={() => editor?.commands.toggleSuperscript()}>
            <SuperscriptIcon className="mr-2 size-4" /> Superscript <MenubarShortcut>⌘.</MenubarShortcut>
          </MenubarItem>
          <MenubarItem onClick={() => editor?.commands.toggleSubscript()}>
            <SubscriptIcon className="mr-2 size-4" /> Subscript <MenubarShortcut>⌘,</MenubarShortcut>
          </MenubarItem>
        </MenubarSubContent>
      </MenubarSub>

      <MenubarSub>
        <MenubarSubTrigger>Change Case</MenubarSubTrigger>
        <MenubarSubContent>
          <MenubarItem onClick={() => applyCase('sentence')}>Sentence case</MenubarItem>
          <MenubarItem onClick={() => applyCase('lower')}>lowercase</MenubarItem>
          <MenubarItem onClick={() => applyCase('upper')}>UPPERCASE</MenubarItem>
          <MenubarItem onClick={() => applyCase('title')}>Title Case</MenubarItem>
        </MenubarSubContent>
      </MenubarSub>

      <MenubarSub>
        <MenubarSubTrigger>Paragraph & Borders</MenubarSubTrigger>
        <MenubarSubContent>
          <MenubarItem onClick={() => editor?.commands.indent()}>Increase indent</MenubarItem>
          <MenubarItem onClick={() => editor?.commands.outdent()}>Decrease indent</MenubarItem>
          <MenubarItem onClick={() => editor?.commands.toggleFirstLineIndent()}>Toggle first-line indent</MenubarItem>
          <MenubarSeparator />
          <MenubarItem onClick={() => editor?.commands.setParagraphBoxStyle('border')}>Box border</MenubarItem>
          <MenubarItem onClick={() => editor?.commands.setParagraphBoxStyle('callout')}>Shaded callout</MenubarItem>
          <MenubarItem onClick={() => editor?.commands.setParagraphBoxStyle('none')}>Remove border/shading</MenubarItem>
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
  const {
    document: data,
    setTitleLocal,
    versions,
    openHistory,
    setIsFindOpen,
    setIsPageSetupOpen,
    setIsSymbolsOpen,
    setIsWordCountOpen,
    setIsShortcutsOpen,
    showRuler,
    setShowRuler,
    showOutline,
    setShowOutline,
    showFormattingMarks,
    setShowFormattingMarks,
    focusMode,
    setFocusMode,
    setZoom,
  } = useDocument();
  const [isInsertCodeOpen, setIsInsertCodeOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onNewDocument = () => {
    createDocument({ title: 'Untitled Document', initialContent: '' })
      .then((doc) => router.push(`/documents/${doc.id}`))
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Something went wrong!'));
  };

  const onDuplicateDocument = () => {
    const content = editor ? editor.getHTML() : data.content;
    createDocument({
      title: `Copy of ${data.title}`,
      initialContent: content,
      kind: data.kind,
      language: data.language,
    })
      .then((doc) => {
        toast.success('Created a copy.');
        router.push(`/documents/${doc.id}`);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Failed to duplicate document.'));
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
          if (isTiptapDocJson(obj)) jsonSnapshot = JSON.stringify(obj, null, 2);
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

  const insertTableOfContents = () => {
    if (!editor) return;
    const headings: { level: number; text: string }[] = [];
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'heading' && node.textContent.trim()) {
        headings.push({ level: (node.attrs.level as number) || 1, text: node.textContent.trim() });
      }
    });

    if (headings.length === 0) {
      toast.info('Add headings (H1–H6) first to generate a Table of Contents.');
      return;
    }

    const items = headings.map((h) => `<li><p>${'  '.repeat(h.level - 1)}${h.text}</p></li>`).join('');
    editor.chain().focus().insertContent(`<h2>Table of Contents</h2><ul>${items}</ul><hr />`).run();
  };

  const insertFootnote = () => {
    if (!editor) return;
    const existingCount = (editor.getHTML().match(/<sup>\[\d+\]<\/sup>/g) ?? []).length;
    const num = existingCount + 1;
    editor
      .chain()
      .focus()
      .insertContent(`<sup>[${num}]</sup>`)
      .insertContentAt(
        editor.state.doc.content.size,
        `<p><span style="font-size: 12px; color: #64748b">[${num}] Footnote text here.</span></p>`,
      )
      .run();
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

  return (
    <>
      <input ref={fileInputRef} type="file" accept={ACCEPTED_IMPORT_EXTENSIONS} onChange={handleImportFile} className="hidden" />

      <nav className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/" aria-label="Back to Slate home" className="shrink-0">
            <Image src="/slate_logo.png" alt="Slate Logo" width={36} height={36} className="rounded-md" priority />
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
                        <FileIcon className="mr-2 size-4" /> Save As
                      </MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem
                          onClick={() =>
                            editor &&
                            onDownload(new Blob([htmlToRtf(editor.getHTML(), data.title)], { type: 'application/rtf' }), `${baseName}.rtf`)
                          }
                        >
                          <FileTextIcon className="mr-2 size-4" /> Word / RTF (.rtf)
                        </MenubarItem>
                        <MenubarItem onClick={() => window.print()}>
                          <BsFilePdf className="mr-2 size-4" /> PDF
                        </MenubarItem>
                        <MenubarItem
                          onClick={() =>
                            editor && onDownload(new Blob([htmlToMarkdown(editor.getHTML())], { type: 'text/markdown' }), `${baseName}.md`)
                          }
                        >
                          <FileCodeIcon className="mr-2 size-4" /> Markdown (.md)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() =>
                            editor &&
                            onDownload(
                              new Blob([JSON.stringify(editor.getJSON(), null, 2)], { type: 'application/json' }),
                              `${baseName}.json`,
                            )
                          }
                        >
                          <FileJsonIcon className="mr-2 size-4" /> JSON (.json)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() => editor && onDownload(new Blob([editor.getHTML()], { type: 'text/html' }), `${baseName}.html`)}
                        >
                          <GlobeIcon className="mr-2 size-4" /> HTML (.html)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() => editor && onDownload(new Blob([editor.getText()], { type: 'text/plain' }), `${baseName}.txt`)}
                        >
                          <FileTextIcon className="mr-2 size-4" /> Plain Text (.txt)
                        </MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>

                    <MenubarItem onClick={() => fileInputRef.current?.click()}>
                      <UploadIcon className="mr-2 size-4" /> Open / Import file...
                    </MenubarItem>
                    <MenubarItem onClick={onNewDocument}>
                      <FilePlusIcon className="mr-2 size-4" /> New Document
                    </MenubarItem>
                    <MenubarItem onClick={onDuplicateDocument}>
                      <CopyIcon className="mr-2 size-4" /> Make a Copy
                    </MenubarItem>

                    <MenubarSeparator />

                    <MenubarItem onClick={openHistory}>
                      <HistoryIcon className="mr-2 size-4" /> Version History
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsPageSetupOpen(true)}>
                      <Settings2Icon className="mr-2 size-4" /> Page Setup
                    </MenubarItem>

                    <MenubarSeparator />

                    <RenameDialog documentId={data.id} initialTitle={data.title} onRenamed={setTitleLocal}>
                      <MenubarItem onClick={(e) => e.stopPropagation()} onSelect={(e) => e.preventDefault()}>
                        <FilePenIcon className="mr-2 size-4" /> Rename
                      </MenubarItem>
                    </RenameDialog>
                    <RemoveDialog documentId={data.id} redirectToHome>
                      <MenubarItem onClick={(e) => e.stopPropagation()} onSelect={(e) => e.preventDefault()}>
                        <Trash2Icon className="mr-2 size-4" /> Remove
                      </MenubarItem>
                    </RemoveDialog>

                    <MenubarSeparator />

                    <MenubarItem onClick={() => window.print()}>
                      <PrinterIcon className="mr-2 size-4" /> Print <MenubarShortcut>⌘P</MenubarShortcut>
                    </MenubarItem>
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">Edit</MenubarTrigger>
                  <MenubarContent>
                    <EditMenuItems onFind={() => setIsFindOpen(true)} />
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">View</MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem onClick={() => setShowOutline(!showOutline)}>
                      <span className="mr-2 inline-flex size-4 items-center justify-center">
                        {showOutline && <CheckIcon className="size-3.5" />}
                      </span>
                      <ListTreeIcon className="mr-2 size-4" /> Navigation Outline
                    </MenubarItem>
                    <MenubarItem onClick={() => setShowRuler(!showRuler)}>
                      <span className="mr-2 inline-flex size-4 items-center justify-center">
                        {showRuler && <CheckIcon className="size-3.5" />}
                      </span>
                      Show Ruler
                    </MenubarItem>
                    <MenubarItem onClick={() => setShowFormattingMarks(!showFormattingMarks)}>
                      <span className="mr-2 inline-flex size-4 items-center justify-center">
                        {showFormattingMarks && <CheckIcon className="size-3.5" />}
                      </span>
                      Formatting Marks (¶)
                    </MenubarItem>
                    <MenubarItem onClick={() => setFocusMode(!focusMode)}>
                      <span className="mr-2 inline-flex size-4 items-center justify-center">
                        {focusMode && <CheckIcon className="size-3.5" />}
                      </span>
                      Focus Mode
                    </MenubarItem>

                    <MenubarSeparator />

                    <MenubarSub>
                      <MenubarSubTrigger>Zoom</MenubarSubTrigger>
                      <MenubarSubContent>
                        {[50, 75, 100, 125, 150, 200].map((level) => (
                          <MenubarItem key={level} onClick={() => setZoom(level)}>
                            {level}%
                          </MenubarItem>
                        ))}
                      </MenubarSubContent>
                    </MenubarSub>
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">Insert</MenubarTrigger>
                  <MenubarContent>
                    <MenubarSub>
                      <MenubarSubTrigger>Table</MenubarSubTrigger>
                      <MenubarSubContent>
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <MenubarItem key={n} onClick={() => editor?.commands.insertTable({ rows: n, cols: n, withHeaderRow: true })}>
                            {n} × {n}
                          </MenubarItem>
                        ))}
                      </MenubarSubContent>
                    </MenubarSub>

                    <MenubarSub>
                      <MenubarSubTrigger>Cover Page</MenubarSubTrigger>
                      <MenubarSubContent>
                        {COVER_PAGES.map((cover) => (
                          <MenubarItem key={cover.id} onClick={() => editor?.chain().focus().insertContentAt(0, cover.html).run()}>
                            {cover.label}
                          </MenubarItem>
                        ))}
                      </MenubarSubContent>
                    </MenubarSub>

                    <MenubarItem onClick={() => editor?.commands.insertPageBreak()}>
                      <FilePlus2Icon className="mr-2 size-4" /> Page Break <MenubarShortcut>⌘↵</MenubarShortcut>
                    </MenubarItem>
                    <MenubarItem onClick={insertTableOfContents}>
                      <ListTreeIcon className="mr-2 size-4" /> Table of Contents
                    </MenubarItem>
                    <MenubarItem onClick={insertFootnote}>Footnote</MenubarItem>
                    <MenubarItem onClick={() => setIsSymbolsOpen(true)}>
                      <OmegaIcon className="mr-2 size-4" /> Special Characters & Emoji
                    </MenubarItem>
                    <MenubarItem
                      onClick={() =>
                        editor
                          ?.chain()
                          .focus()
                          .insertContent(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }))
                          .run()
                      }
                    >
                      <CalendarIcon className="mr-2 size-4" /> Date Stamp
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsInsertCodeOpen(true)}>
                      <Code2Icon className="mr-2 size-4" /> Code Snippet
                    </MenubarItem>
                    <MenubarSeparator />
                    <MenubarItem onClick={() => setIsPageSetupOpen(true)}>Header, Footer & Watermark</MenubarItem>
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">Format</MenubarTrigger>
                  <MenubarContent>
                    <FormatMenuItems />
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-[7px] py-0.5 text-sm font-normal hover:bg-muted">Tools</MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem onClick={() => setIsWordCountOpen(true)}>Word Count & Stats</MenubarItem>
                    <MenubarItem onClick={() => setIsPageSetupOpen(true)}>Page Setup</MenubarItem>
                    <MenubarSeparator />
                    <MenubarItem onClick={() => setIsShortcutsOpen(true)}>
                      <KeyboardIcon className="mr-2 size-4" /> Keyboard Shortcuts <MenubarShortcut>⌘/</MenubarShortcut>
                    </MenubarItem>
                  </MenubarContent>
                </MenubarMenu>
              </Menubar>
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openHistory}
          aria-label="Version history"
          className="h-8 shrink-0 gap-1.5 px-2.5"
        >
          <HistoryIcon className="size-4" />
          <span className="hidden sm:inline">Version History</span>
          {versions.length > 0 && (
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{versions.length}</span>
          )}
        </Button>
      </nav>

      <InsertCodeDialog open={isInsertCodeOpen} onOpenChange={setIsInsertCodeOpen} />
    </>
  );
};
