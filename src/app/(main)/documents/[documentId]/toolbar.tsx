'use client';

import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ChevronDownIcon,
  Code2Icon,
  CodeIcon,
  FileJsonIcon,
  FileTextIcon,
  HighlighterIcon,
  ImageIcon,
  ItalicIcon,
  Link2Icon,
  ListCollapseIcon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  type LucideIcon,
  MinusIcon,
  PlusIcon,
  PrinterIcon,
  QuoteIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  SearchIcon,
  SeparatorHorizontalIcon,
  SpellCheckIcon,
  StrikethroughIcon,
  UnderlineIcon,
  Undo2Icon,
  UploadIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { type EditorViewMode, useDocument } from './document-context';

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

const LineHeightButton = () => {
  const editor = useActiveEditor();

  const lineHeights = [
    { label: 'Default', value: 'normal' },
    { label: 'Single', value: '1' },
    { label: '1.15', value: '1.15' },
    { label: '1.5', value: '1.5' },
    { label: 'Double', value: '2' },
  ];

  const activeNodeType = editor?.isActive('heading') ? 'heading' : 'paragraph';
  const currentLineHeight = (editor?.getAttributes(activeNodeType).lineHeight as string | undefined) || 'normal';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Line height"
          title="Line height"
          className="flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <ListCollapseIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex flex-col gap-y-1 p-1">
        {lineHeights.map(({ label, value }) => (
          <button
            key={value}
            type="button"
            onClick={() => editor?.commands.setLineHeight(value)}
            className={cn(
              'flex items-center gap-x-2 rounded-sm px-2 py-1 hover:bg-neutral-200/80',
              currentLineHeight === value && 'bg-neutral-200/80',
            )}
          >
            <span className="text-sm">{label}</span>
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

  const lists = [
    {
      label: 'Bullet List',
      icon: ListIcon,
      isActive: () => Boolean(editor?.isActive('bulletList')),
      onClick: () => editor?.commands.toggleBulletList(),
    },
    {
      label: 'Ordered List',
      icon: ListOrderedIcon,
      isActive: () => Boolean(editor?.isActive('orderedList')),
      onClick: () => editor?.commands.toggleOrderedList(),
    },
  ];

  const ActiveIcon = editor?.isActive('orderedList') ? ListOrderedIcon : ListIcon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Lists"
          title="Lists"
          className="flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <ActiveIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex flex-col gap-y-1 p-1">
        {lists.map(({ label, icon: Icon, onClick, isActive }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className={cn('flex items-center gap-x-2 rounded-sm px-2 py-1 hover:bg-neutral-200/80', isActive() && 'bg-neutral-200/80')}
          >
            <Icon className="size-4" />
            <span className="text-sm">{label}</span>
          </button>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const AlignButton = () => {
  const editor = useActiveEditor();

  const alignments = [
    {
      label: 'Align Left',
      value: 'left',
      icon: AlignLeftIcon,
    },
    {
      label: 'Align Center',
      value: 'center',
      icon: AlignCenterIcon,
    },
    {
      label: 'Align Right',
      value: 'right',
      icon: AlignRightIcon,
    },
    {
      label: 'Align Justify',
      value: 'justify',
      icon: AlignJustifyIcon,
    },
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
          <span className="text-xs">A</span>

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

  const headings = [
    { label: 'Heading 1', value: 1, fontSize: '32px' },
    { label: 'Heading 2', value: 2, fontSize: '24px' },
    { label: 'Heading 3', value: 3, fontSize: '20px' },
    { label: 'Heading 4', value: 4, fontSize: '18px' },
    { label: 'Heading 5', value: 5, fontSize: '16px' },
    { label: 'Heading 6', value: 6, fontSize: '16px' },
    { label: 'Normal text', value: 0, fontSize: '16px' },
  ] as const;

  const getCurrentHeading = () => {
    for (let level = 1; level <= 6; level++) {
      if (editor?.isActive('heading', { level })) {
        return `Heading ${level}`;
      }
    }

    return headings.at(-1)?.label;
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Text style"
          title="Text style"
          className="flex h-7 min-w-7 shrink-0 items-center justify-center overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <span className="truncate">{getCurrentHeading()}</span>

          <ChevronDownIcon className="ml-2 size-4 shrink-0" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex flex-col gap-y-1 p-1">
        {headings.map(({ label, value, fontSize }) => (
          <DropdownMenuItem key={value} asChild>
            <button
              type="button"
              onClick={() => {
                if (value === 0) editor?.commands.setParagraph();
                else editor?.commands.toggleHeading({ level: value });
              }}
              className={cn(
                'flex items-center gap-x-2 rounded-sm px-2 py-1 hover:bg-neutral-200/80',
                ((value === 0 && !editor?.isActive('heading')) || editor?.isActive('heading', { level: value })) && 'bg-neutral-200/80',
              )}
              style={{ fontSize }}
            >
              {label}
            </button>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const FontFamilyButton = () => {
  const editor = useActiveEditor();

  const fonts = [
    { label: 'Arial', value: 'Arial' },
    { label: 'Times New Roman', value: 'Times New Roman' },
    { label: 'Courier New', value: 'Courier New' },
    { label: 'Georgia', value: 'Georgia' },
    { label: 'Verdana', value: 'Verdana' },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Font family"
          title="Font family"
          className="flex h-7 w-[120px] shrink-0 items-center justify-between overflow-hidden rounded-sm px-1.5 text-sm hover:bg-neutral-200"
        >
          <span className="truncate">{(editor?.getAttributes('textStyle').fontFamily as string | undefined) || 'Arial'}</span>

          <ChevronDownIcon className="ml-2 size-4 shrink-0" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="flex flex-col gap-y-1 p-1">
        {fonts.map(({ label, value }) => (
          <DropdownMenuItem key={value} asChild>
            <button
              type="button"
              onClick={() => editor?.commands.setFontFamily(value)}
              className={cn(
                'flex items-center gap-x-2 rounded-sm px-2 py-1 hover:bg-neutral-200/80',
                editor?.isActive('textStyle', { fontFamily: value }) && 'bg-neutral-200/80',
                value === 'Arial' && editor?.getAttributes('textStyle').fontFamily === undefined && 'bg-neutral-200/80',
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
      onClick={onClick}
      className={cn(
        'flex h-7 min-w-7 items-center justify-center rounded-sm text-sm hover:bg-neutral-200/80 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
        isActive && 'bg-neutral-200/80',
      )}
    >
      <Icon className="size-4" />
    </button>
  );
};

export const Toolbar = () => {
  const editor = useActiveEditor();
  const { viewMode, setViewMode } = useDocument();
  const [spellCheck, setSpellCheck] = useState(true);

  useEffect(() => {
    if (editor) {
      editor.view.dom.setAttribute('spellcheck', String(spellCheck));
    }
  }, [editor, spellCheck]);

  const sections: { label: string; icon: LucideIcon; onClick: () => void; disabled?: boolean; isActive?: boolean }[][] = [
    [
      {
        label: 'Undo',
        icon: Undo2Icon,
        disabled: !editor?.can().undo(),
        onClick: () => editor?.commands.undo(),
      },
      {
        label: 'Redo',
        icon: Redo2Icon,
        disabled: !editor?.can().redo(),
        onClick: () => editor?.commands.redo(),
      },
      {
        label: 'Print',
        icon: PrinterIcon,
        onClick: () => window.print(),
      },
      {
        label: 'Spell Check',
        icon: SpellCheckIcon,
        isActive: spellCheck,
        onClick: () => setSpellCheck((prev) => !prev),
      },
    ],
    [
      {
        label: 'Bold',
        icon: BoldIcon,
        isActive: Boolean(editor?.isActive('bold')),
        disabled: !editor?.can().toggleBold(),
        onClick: () => editor?.commands.toggleBold(),
      },
      {
        label: 'Italic',
        icon: ItalicIcon,
        isActive: Boolean(editor?.isActive('italic')),
        disabled: !editor?.can().toggleItalic(),
        onClick: () => editor?.commands.toggleItalic(),
      },
      {
        label: 'Underline',
        icon: UnderlineIcon,
        isActive: Boolean(editor?.isActive('underline')),
        disabled: !editor?.can().toggleUnderline(),
        onClick: () => editor?.commands.toggleUnderline(),
      },
      {
        label: 'Strikethrough',
        icon: StrikethroughIcon,
        isActive: Boolean(editor?.isActive('strike')),
        disabled: !editor?.can().toggleStrike(),
        onClick: () => editor?.commands.toggleStrike(),
      },
      {
        label: 'Inline Code',
        icon: CodeIcon,
        isActive: Boolean(editor?.isActive('code')),
        disabled: !editor?.can().toggleCode(),
        onClick: () => editor?.commands.toggleCode(),
      },
    ],
    [
      {
        label: 'Code Block',
        icon: Code2Icon,
        isActive: Boolean(editor?.isActive('codeBlock')),
        disabled: !editor?.can().toggleCodeBlock(),
        onClick: () => editor?.commands.toggleCodeBlock(),
      },
      {
        label: 'Blockquote',
        icon: QuoteIcon,
        isActive: Boolean(editor?.isActive('blockquote')),
        disabled: !editor?.can().toggleBlockquote(),
        onClick: () => editor?.commands.toggleBlockquote(),
      },
      {
        label: 'Horizontal Rule',
        icon: SeparatorHorizontalIcon,
        onClick: () => editor?.commands.setHorizontalRule(),
      },
      {
        label: 'List Todo',
        icon: ListTodoIcon,
        isActive: Boolean(editor?.isActive('taskList')),
        disabled: !editor?.can().toggleTaskList(),
        onClick: () => editor?.commands.toggleTaskList(),
      },
      {
        label: 'Remove Formatting',
        icon: RemoveFormattingIcon,
        disabled: !editor?.can().unsetAllMarks(),
        onClick: () => editor?.commands.unsetAllMarks(),
      },
    ],
  ];

  const modes: { id: EditorViewMode; label: string; icon: LucideIcon }[] = [
    { id: 'rich', label: 'Rich', icon: FileTextIcon },
    { id: 'markdown', label: 'MD', icon: CodeIcon },
    { id: 'json', label: 'JSON', icon: FileJsonIcon },
  ];

  return (
    <div className="flex min-h-[40px] items-center justify-between gap-2 overflow-x-auto rounded-[24px] bg-[#f1f4f9] px-2.5 py-0.5">
      <div className={cn('flex items-center gap-x-0.5', viewMode !== 'rich' && 'pointer-events-none opacity-40')}>
        {sections[0].map((item) => (
          <ToolbarButton key={item.label} {...item} />
        ))}

        <Separator orientation="vertical" className="h-6 bg-neutral-300" />

        <FontFamilyButton />
        <Separator orientation="vertical" className="h-6 bg-neutral-300" />
        <HeadingLevelButton />
        <Separator orientation="vertical" className="h-6 bg-neutral-300" />
        <FontSizeButton />
        <Separator orientation="vertical" className="h-6 bg-neutral-300" />

        {sections[1].map((item) => (
          <ToolbarButton key={item.label} {...item} />
        ))}

        <TextColorButton />
        <HighlightColorButton />
        <Separator orientation="vertical" className="h-6 bg-neutral-300" />
        <LinkButton />
        <ImageButton />
        <AlignButton />
        <LineHeightButton />
        <ListButton />

        {sections[2].map((item) => (
          <ToolbarButton key={item.label} {...item} />
        ))}
      </div>

      <div className="flex shrink-0 items-center rounded-full bg-white p-0.5 shadow-sm" role="group" aria-label="Editor mode">
        {modes.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setViewMode(id)}
            aria-pressed={viewMode === id}
            title={`${label} view`}
            className={cn(
              'flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition',
              viewMode === id ? 'bg-indigo-600 text-white' : 'text-neutral-600 hover:bg-neutral-100',
            )}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};
