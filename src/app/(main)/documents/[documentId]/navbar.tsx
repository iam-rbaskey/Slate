'use client';

import {
  BarChart3Icon,
  BoldIcon,
  BookOpenIcon,
  BookmarkPlusIcon,
  CalendarIcon,
  CheckIcon,
  ChevronRightSquareIcon,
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
  ImageIcon,
  ItalicIcon,
  KeyboardIcon,
  ListTreeIcon,
  MoonIcon,
  OmegaIcon,
  PaletteIcon,
  PenLineIcon,
  PencilRulerIcon,
  PrinterIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  ScissorsIcon,
  SearchIcon,
  Settings2Icon,
  ShieldCheckIcon,
  SigmaIcon,
  SparklesIcon,
  SplitSquareVerticalIcon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
  TextIcon,
  Trash2Icon,
  TypeIcon,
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

import { toggleTheme } from '@/components/app-bootstrap';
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
import { getDocumentPath } from '@/lib/document-url';
import { createCustomTemplate, createDocument } from '@/lib/documents-api';
import { exportHtmlToDocx, exportHtmlToOdt, importDocxFile } from '@/lib/docx-io';
import { htmlToRtf } from '@/lib/exporters';
import { htmlToMarkdown, parseImportedFile } from '@/lib/importers';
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
    leftMargin,
    rightMargin,
    pageSettings,
    updatePageSettings,
    setTitleLocal,
    versions,
    openHistory,
    isSuggesting,
    setIsSuggesting,
    setIsFindOpen,
    setIsPageSetupOpen,
    setIsSymbolsOpen,
    setIsWordCountOpen,
    setIsShortcutsOpen,
    setIsStylesOpen,
    setIsReferencesOpen,
    setIsProofingOpen,
    setIsAccessibilityOpen,
    setIsDrawingOpen,
    setIsImageOptionsOpen,
    setIsSnippetsOpen,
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
      .then((doc) => router.push(getDocumentPath(doc)))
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
        router.push(getDocumentPath(doc));
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : 'Failed to duplicate document.'));
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.name.toLowerCase().endsWith('.docx')) {
        const imported = await importDocxFile(file);
        const created = await createDocument({ title: imported.title, initialContent: imported.html, kind: 'doc' });
        if (imported.warnings.length > 0) toast.warning(imported.warnings[0]);
        else toast.success(`Imported ${imported.title}.docx`);
        router.push(getDocumentPath(created));
        return;
      }

      const rawText = await file.text();
      const parsed = parseImportedFile(file.name, rawText);

      const created = await createDocument({
        title: parsed.title,
        initialContent: parsed.contentHtml,
        kind: parsed.kind,
        language: parsed.language,
      });

      if (parsed.warning) toast.warning(parsed.warning);
      else toast.success(`Imported ${parsed.title}`);
      router.push(getDocumentPath(created));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!editor) return;
    try {
      await createCustomTemplate({ title: `${data.title} Template`, content: editor.getHTML(), kind: data.kind });
      toast.success('Saved to My Templates on the home page.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save template.');
    }
  };

  const insertFootnote = () => {
    if (!editor) return;
    const noteId = `fn-${Date.now()}`;
    editor.chain().focus().insertFootnoteRef(noteId).run();
    updatePageSettings({ footnotes: [...pageSettings.footnotes, { id: noteId, text: '' }] });
    setTimeout(() => {
      document.getElementById(`note-${noteId}`)?.focus();
    }, 80);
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
      <input ref={fileInputRef} type="file" accept={`${ACCEPTED_IMPORT_EXTENSIONS},.docx`} onChange={handleImportFile} className="hidden" />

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
                  <MenubarTrigger className="h-auto rounded-sm px-2 py-1 text-[15.5px] font-normal hover:bg-muted">File</MenubarTrigger>
                  <MenubarContent className="print:hidden">
                    <MenubarSub>
                      <MenubarSubTrigger>
                        <FileIcon className="mr-2 size-4" /> Save As
                      </MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem
                          onClick={async () => {
                            if (!editor) return;
                            try {
                              const blob = await exportHtmlToDocx(editor.getHTML(), data.title, { leftMargin, rightMargin, pageSettings });
                              onDownload(blob, `${baseName}.docx`);
                            } catch {
                              toast.error('Failed to export .docx file.');
                            }
                          }}
                        >
                          <FileTextIcon className="mr-2 size-4 text-blue-600" /> Microsoft Word (.docx)
                        </MenubarItem>
                        <MenubarItem
                          onClick={async () => {
                            if (!editor) return;
                            const blob = await exportHtmlToOdt(editor.getHTML(), data.title);
                            onDownload(blob, `${baseName}.odt`);
                          }}
                        >
                          <FileTextIcon className="mr-2 size-4" /> OpenDocument (.odt)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() =>
                            editor &&
                            onDownload(new Blob([htmlToRtf(editor.getHTML(), data.title)], { type: 'application/rtf' }), `${baseName}.rtf`)
                          }
                        >
                          <FileTextIcon className="mr-2 size-4" /> Rich Text (.rtf)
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
                    <MenubarItem onClick={() => void handleSaveAsTemplate()}>
                      <BookmarkPlusIcon className="mr-2 size-4" /> Save as Template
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
                  <MenubarTrigger className="h-auto rounded-sm px-2 py-1 text-[15.5px] font-normal hover:bg-muted">Edit</MenubarTrigger>
                  <MenubarContent>
                    <EditMenuItems onFind={() => setIsFindOpen(true)} />
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-2 py-1 text-[15.5px] font-normal hover:bg-muted">View</MenubarTrigger>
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
                    <MenubarItem onClick={() => updatePageSettings({ darkPageCanvas: !pageSettings.darkPageCanvas })}>
                      <MoonIcon className="mr-2 size-4" /> {pageSettings.darkPageCanvas ? 'Light Page Canvas' : 'Dark Page Canvas'}
                    </MenubarItem>
                    <MenubarItem onClick={() => toggleTheme()}>
                      <MoonIcon className="mr-2 size-4" /> Toggle Dark UI Theme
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
                  <MenubarTrigger className="h-auto rounded-sm px-2 py-1 text-[15.5px] font-normal hover:bg-muted">Insert</MenubarTrigger>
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
                    <MenubarSub>
                      <MenubarSubTrigger>
                        <SplitSquareVerticalIcon className="mr-2 size-4" /> Section Break
                      </MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem onClick={() => editor?.commands.insertSectionBreak({ orientation: 'portrait', columns: 1 })}>
                          Portrait (1 column)
                        </MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertSectionBreak({ orientation: 'landscape', columns: 1 })}>
                          Landscape (1 column)
                        </MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertSectionBreak({ orientation: 'portrait', columns: 2 })}>
                          Two columns
                        </MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>
                    <MenubarItem onClick={() => editor?.commands.insertTableOfContents()}>
                      <ListTreeIcon className="mr-2 size-4" /> Live Table of Contents
                    </MenubarItem>
                    <MenubarItem onClick={insertFootnote}>Footnote / Endnote</MenubarItem>
                    <MenubarSub>
                      <MenubarSubTrigger>
                        <SigmaIcon className="mr-2 size-4" /> Math Equation
                      </MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem onClick={() => editor?.commands.insertMathInline()}>Inline equation</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertMathBlock()}>Block equation</MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>
                    <MenubarSub>
                      <MenubarSubTrigger>
                        <BarChart3Icon className="mr-2 size-4" /> Chart
                      </MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem onClick={() => editor?.commands.insertChart('bar')}>Bar chart</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertChart('line')}>Line chart</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertChart('pie')}>Pie chart</MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>
                    <MenubarItem onClick={() => setIsDrawingOpen(true)}>
                      <PencilRulerIcon className="mr-2 size-4" /> Drawing Canvas
                    </MenubarItem>
                    <MenubarItem onClick={() => editor?.commands.insertTextBox('inline')}>
                      <TypeIcon className="mr-2 size-4" /> Text Box
                    </MenubarItem>
                    <MenubarItem onClick={() => editor?.commands.insertToggleSection('Click to expand section')}>
                      <ChevronRightSquareIcon className="mr-2 size-4" /> Collapsible Toggle
                    </MenubarItem>
                    <MenubarItem onClick={() => editor?.commands.insertToggleHeading(2, 'Collapsible heading')}>
                      <ChevronRightSquareIcon className="mr-2 size-4" /> Toggle Heading
                    </MenubarItem>
                    <MenubarSub>
                      <MenubarSubTrigger>Callout</MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem onClick={() => editor?.commands.insertCallout('tip')}>💡 Tip</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertCallout('info')}>ℹ️ Info</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertCallout('warning')}>⚠️ Warning</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertCallout('success')}>✅ Success</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertCallout('note')}>📝 Note</MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>
                    <MenubarSub>
                      <MenubarSubTrigger>Side-by-Side Columns</MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem onClick={() => editor?.commands.insertColumns(2)}>2 Columns</MenubarItem>
                        <MenubarItem onClick={() => editor?.commands.insertColumns(3)}>3 Columns</MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>
                    <MenubarItem
                      onClick={() => {
                        const url = window.prompt('Paste an https:// URL (YouTube, Loom, Figma, Maps, or webpage):');
                        if (url) editor?.commands.insertEmbed(url);
                      }}
                    >
                      <GlobeIcon className="mr-2 size-4" /> Web Embed / Bookmark
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsSnippetsOpen(true)}>
                      <BookmarkPlusIcon className="mr-2 size-4" /> Reusable Snippet
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsImageOptionsOpen(true)}>
                      <ImageIcon className="mr-2 size-4" /> Image Options (Crop / Alt / Wrap)
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsSymbolsOpen(true)}>
                      <OmegaIcon className="mr-2 size-4" /> Special Characters &amp; Emoji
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
                  <MenubarTrigger className="h-auto rounded-sm px-2 py-1 text-[15.5px] font-normal hover:bg-muted">Format</MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem onClick={() => setIsStylesOpen(true)}>
                      <PaletteIcon className="mr-2 size-4" /> Document Style Gallery
                    </MenubarItem>
                    <MenubarSub>
                      <MenubarSubTrigger>Advanced Lists</MenubarSubTrigger>
                      <MenubarSubContent>
                        <MenubarItem
                          onClick={() => editor?.chain().focus().toggleOrderedList().setListStyleType('orderedList', 'decimal').run()}
                        >
                          Numbered (1, 2, 3)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() => editor?.chain().focus().toggleOrderedList().setListStyleType('orderedList', 'lower-alpha').run()}
                        >
                          Letters (a, b, c)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() => editor?.chain().focus().toggleOrderedList().setListStyleType('orderedList', 'upper-roman').run()}
                        >
                          Roman (I, II, III)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() => editor?.chain().focus().toggleOrderedList().setListStyleType('orderedList', 'legal').run()}
                        >
                          Multi-level Legal (1.1.1)
                        </MenubarItem>
                        <MenubarSeparator />
                        <MenubarItem
                          onClick={() => editor?.chain().focus().toggleBulletList().setListStyleType('bulletList', 'dash').run()}
                        >
                          Dash bullets (–)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() => editor?.chain().focus().toggleBulletList().setListStyleType('bulletList', 'arrow').run()}
                        >
                          Arrow bullets (→)
                        </MenubarItem>
                        <MenubarItem
                          onClick={() => editor?.chain().focus().toggleBulletList().setListStyleType('bulletList', 'check').run()}
                        >
                          Check bullets (✓)
                        </MenubarItem>
                      </MenubarSubContent>
                    </MenubarSub>
                    <MenubarSeparator />
                    <FormatMenuItems />
                  </MenubarContent>
                </MenubarMenu>

                <MenubarMenu>
                  <MenubarTrigger className="h-auto rounded-sm px-2 py-1 text-[15.5px] font-normal hover:bg-muted">Tools</MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem onClick={() => setIsSuggesting(!isSuggesting)}>
                      <PenLineIcon className="mr-2 size-4" /> {isSuggesting ? 'Switch to Editing Mode' : 'Suggesting Mode (Track Changes)'}
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsProofingOpen(true)}>
                      <SparklesIcon className="mr-2 size-4" /> Grammar, Thesaurus &amp; Translate
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsAccessibilityOpen(true)}>
                      <ShieldCheckIcon className="mr-2 size-4" /> Accessibility Checker
                    </MenubarItem>
                    <MenubarItem onClick={() => setIsReferencesOpen(true)}>
                      <BookOpenIcon className="mr-2 size-4" /> Citations, Bibliography &amp; Bookmarks
                    </MenubarItem>
                    <MenubarSeparator />
                    <MenubarItem onClick={() => setIsWordCountOpen(true)}>Word Count &amp; Stats</MenubarItem>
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
          className="h-9 shrink-0 gap-1.5 px-3 text-[15px]"
        >
          <HistoryIcon className="size-[18px]" />
          <span className="hidden sm:inline">Version History</span>
          {versions.length > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{versions.length}</span>
          )}
        </Button>
      </nav>

      <InsertCodeDialog open={isInsertCodeOpen} onOpenChange={setIsInsertCodeOpen} />
    </>
  );
};
