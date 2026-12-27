'use client';

import {
  ArrowDownToLineIcon,
  ArrowLeftToLineIcon,
  ArrowRightToLineIcon,
  ArrowUpToLineIcon,
  Columns2Icon,
  MergeIcon,
  PaintBucketIcon,
  Rows2Icon,
  SplitIcon,
  TablePropertiesIcon,
  Trash2Icon,
} from 'lucide-react';

import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

const CELL_COLORS = ['#ffffff', '#f8fafc', '#e2e8f0', '#fef3c7', '#dcfce7', '#dbeafe', '#f3e8ff', '#ffe4e6'];

interface TableActionButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
  children: React.ReactNode;
}

const TableActionButton = ({ label, onClick, disabled, destructive, children }: TableActionButtonProps) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={cn(
      'flex h-7 items-center gap-1 rounded-sm px-2 text-xs font-medium transition disabled:pointer-events-none disabled:opacity-40',
      destructive ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-700 hover:bg-slate-200/70',
    )}
  >
    {children}
  </button>
);

export const TableToolbar = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);

  if (!editor || !editor.isActive('table')) return null;

  return (
    <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2 py-1 print:hidden">
      <span className="mr-1.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
        <TablePropertiesIcon className="size-3.5" />
        Table
      </span>

      <TableActionButton label="Add row above" onClick={() => editor.chain().focus().addRowBefore().run()}>
        <ArrowUpToLineIcon className="size-3.5" />
        <span className="hidden lg:inline">Row above</span>
      </TableActionButton>
      <TableActionButton label="Add row below" onClick={() => editor.chain().focus().addRowAfter().run()}>
        <ArrowDownToLineIcon className="size-3.5" />
        <span className="hidden lg:inline">Row below</span>
      </TableActionButton>
      <TableActionButton label="Delete row" onClick={() => editor.chain().focus().deleteRow().run()}>
        <Rows2Icon className="size-3.5 text-rose-500" />
        <span className="hidden lg:inline">Del row</span>
      </TableActionButton>

      <Separator orientation="vertical" className="mx-1 h-5 bg-indigo-200" />

      <TableActionButton label="Add column left" onClick={() => editor.chain().focus().addColumnBefore().run()}>
        <ArrowLeftToLineIcon className="size-3.5" />
        <span className="hidden lg:inline">Col left</span>
      </TableActionButton>
      <TableActionButton label="Add column right" onClick={() => editor.chain().focus().addColumnAfter().run()}>
        <ArrowRightToLineIcon className="size-3.5" />
        <span className="hidden lg:inline">Col right</span>
      </TableActionButton>
      <TableActionButton label="Delete column" onClick={() => editor.chain().focus().deleteColumn().run()}>
        <Columns2Icon className="size-3.5 text-rose-500" />
        <span className="hidden lg:inline">Del col</span>
      </TableActionButton>

      <Separator orientation="vertical" className="mx-1 h-5 bg-indigo-200" />

      <TableActionButton
        label="Merge selected cells"
        disabled={!editor.can().mergeCells()}
        onClick={() => editor.chain().focus().mergeCells().run()}
      >
        <MergeIcon className="size-3.5" />
        <span className="hidden md:inline">Merge</span>
      </TableActionButton>
      <TableActionButton label="Split cell" disabled={!editor.can().splitCell()} onClick={() => editor.chain().focus().splitCell().run()}>
        <SplitIcon className="size-3.5" />
        <span className="hidden md:inline">Split</span>
      </TableActionButton>

      <TableActionButton label="Toggle header row" onClick={() => editor.chain().focus().toggleHeaderRow().run()}>
        Header row
      </TableActionButton>
      <TableActionButton label="Toggle header column" onClick={() => editor.chain().focus().toggleHeaderColumn().run()}>
        Header col
      </TableActionButton>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="Cell shading"
            aria-label="Cell shading"
            className="flex h-7 items-center gap-1 rounded-sm px-2 text-xs font-medium text-slate-700 hover:bg-slate-200/70"
          >
            <PaintBucketIcon className="size-3.5" />
            <span className="hidden md:inline">Fill</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="p-2">
          <div className="grid grid-cols-4 gap-1.5">
            {CELL_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Cell color ${color}`}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .setCellAttribute('backgroundColor', color === '#ffffff' ? null : color)
                    .run()
                }
                className="size-6 rounded border border-slate-300 transition hover:scale-110"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <Separator orientation="vertical" className="mx-1 h-5 bg-indigo-200" />

      <TableActionButton label="Delete table" destructive onClick={() => editor.chain().focus().deleteTable().run()}>
        <Trash2Icon className="size-3.5" />
        <span className="hidden md:inline">Delete table</span>
      </TableActionButton>
    </div>
  );
};
