'use client';

import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  CaseSensitiveIcon,
  ChevronDownIcon,
  Code2Icon,
  CodeIcon,
  FilePlus2Icon,
  HighlighterIcon,
  ImageIcon,
  IndentDecreaseIcon,
  IndentIncreaseIcon,
  ItalicIcon,
  Link2Icon,
  ListCollapseIcon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  type LucideIcon,
  MinusIcon,
  OmegaIcon,
  PaintbrushIcon,
  PilcrowIcon,
  PlusIcon,
  PrinterIcon,
  QuoteIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  SearchIcon,
  SeparatorHorizontalIcon,
  SpellCheckIcon,
  SquareIcon,
  StrikethroughIcon,
  SubscriptIcon,
  SuperscriptIcon,
  TableIcon,
  UnderlineIcon,
  Undo2Icon,
  UploadIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { FONT_OPTIONS, ensureGoogleFontLoaded, getFontDisplayLabel } from '@/lib/google-fonts';
import { type TextCaseMode, transformTextCase } from '@/lib/text-case';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

const MIN_FONT_SIZE = 1;
const MAX_FONT_SIZE = 400;

const COLOR_SWATCHES = [
  '#000000',
  '#434343',
  '#666666',
  '#999999',
  '#e03131',
  '#e8590c',
  '#fcc419',
  '#2f9e44',
  '#0c8599',
  '#1971c2',
  '#6741d9',
  '#c2255c',
  '#ffe3e3',
  '#fff3bf',
  '#d3f9d8',
  '#d0ebff',
];

function useActiveEditor() {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);
  return editor;
}

interface ColorPaletteProps {
  value?: string;
  onSelect: (color: string) => void;
  onReset: () => void;
  resetLabel: string;
}

const ColorPalette = ({ value, onSelect, onReset, resetLabel }: ColorPaletteProps) => {
  return (
    <div className="flex w-52 flex-col gap-2 p-2.5">
      <div className="grid grid-cols-8 gap-1">
        {COLOR_SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            aria-label={`Color ${swatch}`}
            title={swatch}
            onClick={() => onSelect(swatch)}
            className={cn(
              'size-5 rounded-sm border border-neutral-300 transition hover:scale-110',
              value?.toLowerCase() === swatch && 'ring-2 ring-neutral-900 ring-offset-1',
            )}
            style={{ backgroundColor: swatch }}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
          <span>Custom</span>
          <input
            type="color"
            value={value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
            onChange={(e) => onSelect(e.target.value)}
            aria-label="Custom color"
            className="size-6 cursor-pointer rounded border border-neutral-300 bg-transparent p-0"
          />
        </label>

        <Button type="button" variant="ghost" size="sm" onClick={onReset} className="h-6 px-2 text-xs">
          {resetLabel}
        </Button>
      </div>
    </div>
  );
};

interface CopiedStyle {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  superscript: boolean;
  subscript: boolean;
  color?: string;
  highlight?: string;
  fontFamily?: string;
  fontSize?: string;
}

const FormatPainterButton = () => {
  const editor = useActiveEditor();
  const [copiedStyle, setCopiedStyle] = useState<CopiedStyle | null>(null);

  useEffect(() => {
    if (!copiedStyle || !editor) return;

    const handleMouseUp = () => {
      const { from, to } = editor.state.selection;
      if (from === to) return;

      let chain = editor.chain().focus();
      chain = copiedStyle.bold ? chain.setBold() : chain.unsetBold();
      chain = copiedStyle.italic ? chain.setItalic() : chain.unsetItalic();
      chain = copiedStyle.underline ? chain.setUnderline() : chain.unsetUnderline();
      chain = copiedStyle.strike ? chain.setStrike() : chain.unsetStrike();
      chain = copiedStyle.superscript ? chain.setSuperscript() : chain.unsetSuperscript();
      chain = copiedStyle.subscript ? chain.setSubscript() : chain.unsetSubscript();
      chain = copiedStyle.color ? chain.setColor(copiedStyle.color) : chain.unsetColor();
      chain = copiedStyle.highlight ? chain.setHighlight({ color: copiedStyle.highlight }) : chain.unsetHighlight();
      if (copiedStyle.fontFamily) chain = chain.setFontFamily(copiedStyle.fontFamily);
      if (copiedStyle.fontSize) chain = chain.setFontSize(copiedStyle.fontSize);
      chain.run();

      setCopiedStyle(null);
      toast.success('Formatting applied.');
    };

    const dom = editor.view.dom;
    dom.addEventListener('mouseup', handleMouseUp);
    return () => dom.removeEventListener('mouseup', handleMouseUp);
  }, [copiedStyle, editor]);

  const handleClick = () => {
    if (copiedStyle) {
      setCopiedStyle(null);
      return;
    }
    if (!editor) return;
    setCopiedStyle({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      superscript: editor.isActive('superscript'),
      subscript: editor.isActive('subscript'),
      color: editor.getAttributes('textStyle').color as string | undefined,
      highlight: editor.getAttributes('highlight').color as string | undefined,
      fontFamily: editor.getAttributes('textStyle').fontFamily as string | undefined,
      fontSize: editor.getAttributes('textStyle').fontSize as string | undefined,
    });
    toast.info('Format copied — select text to apply it.');
  };

  return (
    <button
      type="button"
      aria-label="Format painter"
      title={copiedStyle ? 'Cancel format painter' : 'Format painter (copy style)'}
      aria-pressed={Boolean(copiedStyle)}
      onClick={handleClick}
      className={cn(
        'flex h-7 min-w-7 items-center justify-center rounded-sm text-sm hover:bg-neutral-200/80',
        copiedStyle && 'bg-indigo-100 text-indigo-700 ring-1 ring-indigo-300',
      )}
    >
      <PaintbrushIcon className="size-4" />
    </button>
  );
};

const ChangeCaseButton = () => {
  const editor = useActiveEditor();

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

  const options: { label: string; mode: TextCaseMode; sample: string }[] = [
    { label: 'Sentence case', mode: 'sentence', sample: 'Hello world' },
    { label: 'lowercase', mode: 'lower', sample: 'hello world' },
    { label: 'UPPERCASE', mode: 'upper', sample: 'HELLO WORLD' },
    { label: 'Title Case', mode: 'title', sample: 'Hello World' },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Change case"
          title="Change case"
          className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-sm px-1 text-sm hover:bg-neutral-200"
        >
          <CaseSensitiveIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44 p-1">
        {options.map(({ label, mode, sample }) => (
          <DropdownMenuItem key={mode} onClick={() => applyCase(mode)} className="flex justify-between text-xs">
            <span>{label}</span>
            <span className="text-muted-foreground">{sample}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const BordersShadingButton = () => {
  const editor = useActiveEditor();
  const activeType = editor?.isActive('heading') ? 'heading' : 'paragraph';
  const current = (editor?.getAttributes(activeType).boxStyle as string | undefined) || 'none';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Borders and shading"
          title="Borders & shading"
          className={cn(
            'flex h-7 min-w-7 shrink-0 items-center justify-center rounded-sm px-1 text-sm hover:bg-neutral-200',
            current !== 'none' && 'bg-neutral-200/80',
          )}
        >
          <SquareIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44 p-1">
        <DropdownMenuItem onClick={() => editor?.commands.setParagraphBoxStyle('none')} className="text-xs">
          None
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => editor?.commands.setParagraphBoxStyle('border')} className="text-xs">
          Box Border
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => editor?.commands.setParagraphBoxStyle('callout')} className="text-xs">
          Shaded Callout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const TableGridButton = () => {
  const editor = useActiveEditor();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState({ rows: 0, cols: 0 });

  const insert = (rows: number, cols: number) => {
    editor?.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
    setOpen(false);
    setHover({ rows: 0, cols: 0 });
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Insert table"
          title="Insert table"
          className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-sm px-1 text-sm hover:bg-neutral-200"
        >
          <TableIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="p-2.5">
        <p className="mb-1.5 text-center text-xs font-medium text-slate-600">
          {hover.rows > 0 ? `${hover.rows} × ${hover.cols} Table` : 'Select table size'}
        </p>
        <div className="grid grid-cols-8 gap-0.5" onMouseLeave={() => setHover({ rows: 0, cols: 0 })}>
          {Array.from({ length: 64 }).map((_, idx) => {
            const row = Math.floor(idx / 8) + 1;
            const col = (idx % 8) + 1;
            const active = row <= hover.rows && col <= hover.cols;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Insert ${row} by ${col} table`}
                onMouseEnter={() => setHover({ rows: row, cols: col })}
                onClick={() => insert(row, col)}
                className={cn(
                  'size-4 rounded-[2px] border transition',
                  active ? 'border-indigo-500 bg-indigo-200' : 'border-slate-300 bg-white',
                )}
              />
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const LineHeightButton = () => {
  const editor = useActiveEditor();

  const lineHeights = [
    { label: 'Default', value: 'normal' },
    { label: 'Single (1.0)', value: '1' },
    { label: '1.15', value: '1.15' },
    { label: '1.5', value: '1.5' },
    { label: 'Double (2.0)', value: '2' },
  ];

  const spacings = [
    { label: 'No space after', after: 0 },
    { label: 'Small (4pt)', after: 4 },
    { label: 'Normal (8pt)', after: 8 },
    { label: 'Relaxed (12pt)', after: 12 },
    { label: 'Large (18pt)', after: 18 },
  ];

  const activeNodeType = editor?.isActive('heading') ? 'heading' : 'paragraph';
  const currentLineHeight = (editor?.getAttributes(activeNodeType).lineHeight as string | undefined) || 'normal';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Line and paragraph spacing"
          title="Line & paragraph spacing"
          className="flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <ListCollapseIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex w-44 flex-col gap-y-0.5 p-1">
        <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Line Height</p>
        {lineHeights.map(({ label, value }) => (
          <button
            key={value}
            type="button"
            onClick={() => editor?.commands.setLineHeight(value)}
            className={cn(
              'flex items-center gap-x-2 rounded-sm px-2 py-1 text-left text-xs hover:bg-neutral-200/80',
              currentLineHeight === value && 'bg-neutral-200/80 font-medium',
            )}
          >
            {label}
          </button>
        ))}

        <DropdownMenuSeparator />

        <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Space After</p>
        {spacings.map(({ label, after }) => (
          <button
            key={after}
            type="button"
            onClick={() => editor?.commands.setParagraphSpacing({ after })}
            className="flex items-center gap-x-2 rounded-sm px-2 py-1 text-left text-xs hover:bg-neutral-200/80"
          >
            {label}
          </button>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const FontSizeButton = () => {
  const editor = useActiveEditor();

  const currentSize = editor?.getAttributes('textStyle').fontSize as string | undefined;
  const currentFontSize = currentSize ? currentSize.replace('px', '') : '16';

  const [inputValue, setInputValue] = useState(currentFontSize);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setInputValue(currentFontSize);
    }
  }, [currentFontSize, isEditing]);

  const applyFontSize = (rawSize: string) => {
    if (!/^\d+$/.test(rawSize.trim())) {
      setInputValue(currentFontSize);
      setIsEditing(false);
      return;
    }

    const parsed = Number.parseInt(rawSize, 10);
    const clamped = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, parsed));

    editor?.commands.setFontSize(`${clamped}px`);
    setInputValue(clamped.toString());
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyFontSize(inputValue);
      editor?.commands.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setInputValue(currentFontSize);
      setIsEditing(false);
      editor?.commands.focus();
    }
  };

  const numericCurrent = Number.parseInt(currentFontSize, 10) || 16;

  const increment = () => {
    const next = Math.min(MAX_FONT_SIZE, numericCurrent + 1);
    editor?.commands.setFontSize(`${next}px`);
    setInputValue(next.toString());
  };

  const decrement = () => {
    const next = Math.max(MIN_FONT_SIZE, numericCurrent - 1);
    editor?.commands.setFontSize(`${next}px`);
    setInputValue(next.toString());
  };

  return (
    <div className="flex items-center gap-x-0.5">
      <button
        type="button"
        aria-label="Decrease font size"
        title="Decrease font size"
        onMouseDown={(e) => e.preventDefault()}
        onClick={decrement}
        className="flex size-7 shrink-0 items-center justify-center rounded-sm hover:bg-neutral-200"
      >
        <MinusIcon className="size-4" />
      </button>

      {isEditing ? (
        <input
          autoFocus
          type="text"
          inputMode="numeric"
          aria-label="Font size"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onBlur={() => applyFontSize(inputValue)}
          onKeyDown={handleKeyDown}
          className="h-7 w-10 rounded-sm border border-neutral-400 bg-transparent text-center text-sm focus:outline-none focus:ring-0"
        />
      ) : (
        <button
          type="button"
          aria-label={`Font size ${currentFontSize}`}
          title="Font size"
          onClick={() => {
            setInputValue(currentFontSize);
            setIsEditing(true);
          }}
          className="h-7 w-10 cursor-text rounded-sm border border-neutral-400 bg-transparent text-center text-sm"
        >
          {currentFontSize}
        </button>
      )}

      <button
        type="button"
        aria-label="Increase font size"
        title="Increase font size"
        onMouseDown={(e) => e.preventDefault()}
        onClick={increment}
        className="flex size-7 shrink-0 items-center justify-center rounded-sm hover:bg-neutral-200"
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
};

const ListButton = () => {
  const editor = useActiveEditor();
  const ActiveIcon = editor?.isActive('orderedList') ? ListOrderedIcon : ListIcon;

  const bulletStyles = [
    { label: '• Disc', value: 'disc' },
    { label: '◦ Circle', value: 'circle' },
    { label: '▪ Square', value: 'square' },
  ];

  const orderedStyles = [
    { label: '1, 2, 3', value: 'decimal' },
    { label: 'a, b, c', value: 'lower-alpha' },
    { label: 'A, B, C', value: 'upper-alpha' },
    { label: 'i, ii, iii', value: 'lower-roman' },
    { label: 'I, II, III', value: 'upper-roman' },
  ];

  const applyBulletStyle = (style: string) => {
    if (!editor?.isActive('bulletList')) editor?.chain().focus().toggleBulletList().run();
    editor?.commands.setListStyleType('bulletList', style);
  };

  const applyOrderedStyle = (style: string) => {
    if (!editor?.isActive('orderedList')) editor?.chain().focus().toggleOrderedList().run();
    editor?.commands.setListStyleType('orderedList', style);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Lists"
          title="Bullet & numbered lists"
          className={cn(
            'flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200',
            (editor?.isActive('bulletList') || editor?.isActive('orderedList')) && 'bg-neutral-200/80',
          )}
        >
          <ActiveIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex w-40 flex-col gap-y-0.5 p-1">
        <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Bullets</p>
        {bulletStyles.map((b) => (
          <button
            key={b.value}
            type="button"
            onClick={() => applyBulletStyle(b.value)}
            className="rounded-sm px-2 py-1 text-left text-xs hover:bg-neutral-200/80"
          >
            {b.label}
          </button>
        ))}

        <DropdownMenuSeparator />

        <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Numbering</p>
        {orderedStyles.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => applyOrderedStyle(o.value)}
            className="rounded-sm px-2 py-1 text-left text-xs hover:bg-neutral-200/80"
          >
            {o.label}
          </button>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const AlignButton = () => {
  const editor = useActiveEditor();

  const alignments = [
    { label: 'Align Left', value: 'left', icon: AlignLeftIcon },
    { label: 'Align Center', value: 'center', icon: AlignCenterIcon },
    { label: 'Align Right', value: 'right', icon: AlignRightIcon },
    { label: 'Align Justify', value: 'justify', icon: AlignJustifyIcon },
  ];

  const activeAlignment = alignments.find(({ value }) => editor?.isActive({ textAlign: value })) ?? alignments[0];
  const ActiveIcon = activeAlignment.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Text alignment"
          title={activeAlignment.label}
          className="flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <ActiveIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex flex-col gap-y-1 p-1">
        {alignments.map(({ label, value, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => editor?.commands.setTextAlign(value)}
            className={cn(
              'flex items-center gap-x-2 rounded-sm px-2 py-1 hover:bg-neutral-200/80',
              editor?.isActive({ textAlign: value }) && 'bg-neutral-200/80',
            )}
          >
            <Icon className="size-4" />
            <span className="text-sm">{label}</span>
          </button>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const ImageButton = () => {
  const editor = useActiveEditor();
  const [imageUrl, setImageUrl] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const onChange = (src: string, alt?: string) => {
    if (!src.trim()) return;
    editor?.commands.setImage({ src, alt });
  };

  const onUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image must be smaller than 10 MB.');
        return;
      }

      const toastId = toast.loading('Uploading image...');
      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('/api/uploads', {
          method: 'POST',
          body: formData,
        });

        const data = (await response.json()) as { url?: string; error?: string };
        if (!response.ok || !data.url) {
          throw new Error(data.error || 'Failed to upload image.');
        }

        onChange(data.url, file.name || 'Uploaded Image');
        toast.success('Image uploaded.', { id: toastId });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to upload image.', { id: toastId });
      }
    };

    input.click();
  };

  const handleImageUrlSubmit = () => {
    const trimmed = imageUrl.trim();
    if (!trimmed) return;

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'data:') {
        toast.error('Please enter a valid http, https, or data image URL.');
        return;
      }
    } catch {
      toast.error('Please enter a valid image URL.');
      return;
    }

    onChange(trimmed, 'URL Image');
    setImageUrl('');
    setIsDialogOpen(false);
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Insert image"
            title="Insert image"
            className="flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
          >
            <ImageIcon className="size-4" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent>
          <DropdownMenuItem onClick={onUpload}>
            <UploadIcon className="mr-2 size-4" />
            Upload
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => setIsDialogOpen(true)}>
            <SearchIcon className="mr-2 size-4" />
            Paste image url
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert image URL</DialogTitle>
          </DialogHeader>

          <Input
            type="url"
            placeholder="https://example.com/image.png"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleImageUrlSubmit();
            }}
          />

          <DialogFooter>
            <Button type="button" onClick={handleImageUrlSubmit} disabled={!imageUrl.trim()}>
              Insert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

const LinkButton = () => {
  const editor = useActiveEditor();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);

  const hasActiveLink = Boolean(editor?.isActive('link'));

  const onApply = (href: string) => {
    const trimmed = href.trim();
    if (!trimmed) {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      setValue('');
      setOpen(false);
      return;
    }
    editor?.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    setValue('');
    setOpen(false);
  };

  const onRemove = () => {
    editor?.chain().focus().extendMarkRange('link').unsetLink().run();
    setValue('');
    setOpen(false);
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) setValue((editor?.getAttributes('link').href as string | undefined) || '');
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Insert or edit link"
          title="Link"
          aria-pressed={hasActiveLink}
          className={cn(
            'flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200',
            hasActiveLink && 'bg-neutral-200/80',
          )}
        >
          <Link2Icon className="size-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="p-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onApply(value);
          }}
          className="flex items-center gap-x-2"
        >
          <Input type="url" placeholder="https://example.com" value={value} onChange={(e) => setValue(e.target.value)} />
          <Button type="submit" disabled={!value.trim() && !hasActiveLink}>
            Apply
          </Button>
          {hasActiveLink && (
            <Button type="button" variant="outline" onClick={onRemove}>
              Remove
            </Button>
          )}
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const HighlightColorButton = () => {
  const editor = useActiveEditor();
  const value = editor?.getAttributes('highlight').color as string | undefined;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Highlight color"
          title="Highlight color"
          className="flex h-7 min-w-7 shrink-0 flex-col items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <HighlighterIcon className="size-4" />
          <div className="h-0.5 w-full" style={{ backgroundColor: value || 'transparent' }} />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="p-0">
        <ColorPalette
          value={value}
          onSelect={(color) => editor?.chain().focus().setHighlight({ color }).run()}
          onReset={() => editor?.chain().focus().unsetHighlight().run()}
          resetLabel="None"
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const TextColorButton = () => {
  const editor = useActiveEditor();
  const value = (editor?.getAttributes('textStyle').color as string | undefined) || '#000000';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Text color"
          title="Text color"
          className="flex h-7 min-w-7 shrink-0 flex-col items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <span className="text-xs font-semibold">A</span>
          <div className="h-0.5 w-full" style={{ backgroundColor: value }} />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="p-0">
        <ColorPalette
          value={value}
          onSelect={(color) => editor?.chain().focus().setColor(color).run()}
          onReset={() => editor?.chain().focus().unsetColor().run()}
          resetLabel="Reset"
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const HeadingLevelButton = () => {
  const editor = useActiveEditor();

  const styles = [
    { label: 'Normal text', type: 'paragraph', fontSize: '14px', fontWeight: 400 },
    { label: 'Title', type: 'title', fontSize: '26px', fontWeight: 700 },
    { label: 'Subtitle', type: 'subtitle', fontSize: '17px', fontWeight: 400, color: '#64748b' },
    { label: 'Heading 1', level: 1, fontSize: '22px', fontWeight: 700 },
    { label: 'Heading 2', level: 2, fontSize: '19px', fontWeight: 600 },
    { label: 'Heading 3', level: 3, fontSize: '16px', fontWeight: 600 },
    { label: 'Heading 4', level: 4, fontSize: '15px', fontWeight: 600 },
    { label: 'Heading 5', level: 5, fontSize: '14px', fontWeight: 600 },
    { label: 'Heading 6', level: 6, fontSize: '13px', fontWeight: 600 },
  ] as const;

  const getCurrentHeading = () => {
    for (let level = 1; level <= 6; level++) {
      if (editor?.isActive('heading', { level })) {
        return `Heading ${level}`;
      }
    }
    return 'Normal text';
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Quick styles"
          title="Quick styles"
          className="flex h-7 w-[108px] shrink-0 items-center justify-between overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <span className="truncate">{getCurrentHeading()}</span>
          <ChevronDownIcon className="ml-1 size-4 shrink-0" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex w-52 flex-col gap-y-0.5 p-1">
        {styles.map((item) => (
          <DropdownMenuItem key={item.label} asChild>
            <button
              type="button"
              onClick={() => {
                if ('level' in item) {
                  editor?.chain().focus().toggleHeading({ level: item.level }).run();
                } else if (item.type === 'title') {
                  editor?.chain().focus().setHeading({ level: 1 }).setFontSize('34px').run();
                } else if (item.type === 'subtitle') {
                  editor?.chain().focus().setParagraph().setFontSize('18px').setColor('#64748b').run();
                } else {
                  editor?.chain().focus().setParagraph().run();
                }
              }}
              className={cn(
                'flex items-center rounded-sm px-2 py-1 hover:bg-neutral-200/80',
                (('level' in item && editor?.isActive('heading', { level: item.level })) ||
                  (!('level' in item) && item.type === 'paragraph' && !editor?.isActive('heading'))) &&
                  'bg-neutral-200/80',
              )}
              style={{ fontSize: item.fontSize, fontWeight: item.fontWeight, color: 'color' in item ? item.color : undefined }}
            >
              {item.label}
            </button>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const FontFamilyButton = () => {
  const editor = useActiveEditor();
  const currentFont = editor?.getAttributes('textStyle').fontFamily as string | undefined;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Font family"
          title="Font family"
          className="flex h-7 w-[116px] shrink-0 items-center justify-between overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <span className="truncate">{getFontDisplayLabel(currentFont)}</span>
          <ChevronDownIcon className="ml-1 size-4 shrink-0" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex max-h-72 w-52 flex-col gap-y-0.5 overflow-y-auto p-1">
        {FONT_OPTIONS.map(({ label, value }) => (
          <DropdownMenuItem key={label} asChild>
            <button
              type="button"
              onMouseEnter={() => ensureGoogleFontLoaded(value)}
              onClick={() => {
                ensureGoogleFontLoaded(value);
                editor?.commands.setFontFamily(value);
              }}
              className={cn(
                'flex items-center gap-x-2 rounded-sm px-2 py-1 hover:bg-neutral-200/80',
                currentFont === value && 'bg-neutral-200/80 font-medium',
              )}
              style={{ fontFamily: value }}
            >
              <span className="text-sm">{label}</span>
            </button>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

interface ToolbarButtonProps {
  label: string;
  onClick?: () => void;
  isActive?: boolean;
  disabled?: boolean;
  icon: LucideIcon;
}

const ToolbarButton = ({ label, onClick, isActive, disabled, icon: Icon }: ToolbarButtonProps) => {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={isActive}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'flex h-7 min-w-7 shrink-0 items-center justify-center rounded-sm text-sm hover:bg-neutral-200/80 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        isActive && 'bg-neutral-200/80',
      )}
    >
      <Icon className="size-4" />
    </button>
  );
};

export const Toolbar = () => {
  const editor = useActiveEditor();
  const { showFormattingMarks, setShowFormattingMarks, setIsFindOpen, setIsSymbolsOpen } = useDocument();
  const [spellCheck, setSpellCheck] = useState(true);

  useEffect(() => {
    if (editor) {
      editor.view.dom.setAttribute('spellcheck', String(spellCheck));
    }
  }, [editor, spellCheck]);

  const sections: ToolbarButtonProps[][] = [
    [
      { label: 'Undo', icon: Undo2Icon, disabled: !editor?.can().undo(), onClick: () => editor?.commands.undo() },
      { label: 'Redo', icon: Redo2Icon, disabled: !editor?.can().redo(), onClick: () => editor?.commands.redo() },
      { label: 'Print', icon: PrinterIcon, onClick: () => window.print() },
      { label: 'Spell Check', icon: SpellCheckIcon, isActive: spellCheck, onClick: () => setSpellCheck((prev) => !prev) },
      {
        label: 'Show/Hide formatting marks',
        icon: PilcrowIcon,
        isActive: showFormattingMarks,
        onClick: () => setShowFormattingMarks(!showFormattingMarks),
      },
    ],
    [
      { label: 'Bold', icon: BoldIcon, isActive: Boolean(editor?.isActive('bold')), onClick: () => editor?.commands.toggleBold() },
      { label: 'Italic', icon: ItalicIcon, isActive: Boolean(editor?.isActive('italic')), onClick: () => editor?.commands.toggleItalic() },
      {
        label: 'Underline',
        icon: UnderlineIcon,
        isActive: Boolean(editor?.isActive('underline')),
        onClick: () => editor?.commands.toggleUnderline(),
      },
      {
        label: 'Strikethrough',
        icon: StrikethroughIcon,
        isActive: Boolean(editor?.isActive('strike')),
        onClick: () => editor?.commands.toggleStrike(),
      },
      {
        label: 'Superscript',
        icon: SuperscriptIcon,
        isActive: Boolean(editor?.isActive('superscript')),
        onClick: () => editor?.commands.toggleSuperscript(),
      },
      {
        label: 'Subscript',
        icon: SubscriptIcon,
        isActive: Boolean(editor?.isActive('subscript')),
        onClick: () => editor?.commands.toggleSubscript(),
      },
      {
        label: 'Inline Code',
        icon: CodeIcon,
        isActive: Boolean(editor?.isActive('code')),
        onClick: () => editor?.commands.toggleCode(),
      },
    ],
    [
      { label: 'Decrease Indent', icon: IndentDecreaseIcon, onClick: () => editor?.commands.outdent() },
      { label: 'Increase Indent', icon: IndentIncreaseIcon, onClick: () => editor?.commands.indent() },
      {
        label: 'Task List',
        icon: ListTodoIcon,
        isActive: Boolean(editor?.isActive('taskList')),
        onClick: () => editor?.commands.toggleTaskList(),
      },
      {
        label: 'Code Block',
        icon: Code2Icon,
        isActive: Boolean(editor?.isActive('codeBlock')),
        onClick: () => editor?.commands.toggleCodeBlock(),
      },
      {
        label: 'Blockquote',
        icon: QuoteIcon,
        isActive: Boolean(editor?.isActive('blockquote')),
        onClick: () => editor?.commands.toggleBlockquote(),
      },
      { label: 'Horizontal Rule', icon: SeparatorHorizontalIcon, onClick: () => editor?.commands.setHorizontalRule() },
      { label: 'Page Break', icon: FilePlus2Icon, onClick: () => editor?.commands.insertPageBreak() },
      { label: 'Special Characters & Emoji', icon: OmegaIcon, onClick: () => setIsSymbolsOpen(true) },
      { label: 'Find & Replace', icon: SearchIcon, onClick: () => setIsFindOpen(true) },
      { label: 'Clear Formatting', icon: RemoveFormattingIcon, onClick: () => editor?.commands.unsetAllMarks() },
    ],
  ];

  return (
    <div className="flex min-h-[40px] items-center gap-x-0.5 overflow-x-auto rounded-[24px] bg-[#f1f4f9] px-2.5 py-0.5">
      {sections[0].map((item) => (
        <ToolbarButton key={item.label} {...item} />
      ))}
      <FormatPainterButton />

      <Separator orientation="vertical" className="mx-0.5 h-6 bg-neutral-300" />
      <FontFamilyButton />
      <Separator orientation="vertical" className="mx-0.5 h-6 bg-neutral-300" />
      <HeadingLevelButton />
      <Separator orientation="vertical" className="mx-0.5 h-6 bg-neutral-300" />
      <FontSizeButton />
      <Separator orientation="vertical" className="mx-0.5 h-6 bg-neutral-300" />

      {sections[1].map((item) => (
        <ToolbarButton key={item.label} {...item} />
      ))}
      <ChangeCaseButton />
      <TextColorButton />
      <HighlightColorButton />

      <Separator orientation="vertical" className="mx-0.5 h-6 bg-neutral-300" />
      <LinkButton />
      <ImageButton />
      <TableGridButton />
      <AlignButton />
      <LineHeightButton />
      <ListButton />
      <BordersShadingButton />

      {sections[2].map((item) => (
        <ToolbarButton key={item.label} {...item} />
      ))}
    </div>
  );
};
