'use client';

import {
  ArrowDownIcon,
  ArrowDownToLineIcon,
  ArrowLeftToLineIcon,
  ArrowRightToLineIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ArrowUpToLineIcon,
  Columns2Icon,
  MergeIcon,
  PaintBucketIcon,
  Rows2Icon,
  SplitIcon,
  TablePropertiesIcon,
  Trash2Icon,
} from 'lucide-react';
import { toast } from 'sonner';

import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import type { TableTheme } from '@/extensions/table-cell-bg';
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
      'flex h-8 items-center gap-1 rounded-sm px-2 text-[13.5px] font-medium transition disabled:pointer-events-none disabled:opacity-40',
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

  const sortActiveColumn = (direction: 'asc' | 'desc') => {
    const { state } = editor;
    const { $from } = state.selection;
    let tablePos = -1;
    let tableNode = null;
    let rowIndex = -1;
    let colIndex = 0;

    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      if (node.type.name === 'table') {
        tablePos = $from.before(d);
        tableNode = node;
        if (d + 1 <= $from.depth) rowIndex = $from.index(d);
        if (d + 2 <= $from.depth) colIndex = $from.index(d + 1);
        break;
      }
    }

    if (!tableNode || tablePos < 0 || tableNode.childCount < 2) return;
    const rows: (typeof tableNode.firstChild)[] = [];
    for (let i = 0; i < tableNode.childCount; i++) rows.push(tableNode.child(i));

    const firstIsHeader = rows[0]?.firstChild?.type.name === 'tableHeader';
    const headerRows = firstIsHeader ? [rows[0]] : [];
    const dataRows = firstIsHeader ? rows.slice(1) : rows;
    if (dataRows.length < 2) return;
    void rowIndex;

    const sorted = dataRows.slice().sort((a, b) => {
      const textA = (a?.child(Math.min(colIndex, (a?.childCount ?? 1) - 1))?.textContent ?? '').trim();
      const textB = (b?.child(Math.min(colIndex, (b?.childCount ?? 1) - 1))?.textContent ?? '').trim();
      const numA = Number(textA);
      const numB = Number(textB);
      const cmp = !Number.isNaN(numA) && !Number.isNaN(numB) && textA !== '' && textB !== '' ? numA - numB : textA.localeCompare(textB);
      return direction === 'asc' ? cmp : -cmp;
    });

    const rebuilt = tableNode.type.create(
      tableNode.attrs,
      [...headerRows, ...sorted].filter((r): r is NonNullable<typeof r> => r !== null),
    );
    editor.view.dispatch(state.tr.replaceWith(tablePos, tablePos + tableNode.nodeSize, rebuilt));
    toast.success(`Sorted column ${direction === 'asc' ? 'A–Z' : 'Z–A'}.`);
  };

  const moveCurrentRow = (delta: -1 | 1) => {
    const { state } = editor;
    const { $from } = state.selection;
    let tablePos = -1;
    let tableNode = null;
    let rowIndex = -1;

    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      if (node.type.name === 'table') {
        tablePos = $from.before(d);
        tableNode = node;
        if (d + 1 <= $from.depth) rowIndex = $from.index(d);
        break;
      }
    }

    if (!tableNode || tablePos < 0 || rowIndex < 0) return;
    const targetIdx = rowIndex + delta;
    if (targetIdx < 0 || targetIdx >= tableNode.childCount) return;

    const rows = [];
    for (let i = 0; i < tableNode.childCount; i++) rows.push(tableNode.child(i));
    const temp = rows[rowIndex];
    rows[rowIndex] = rows[targetIdx];
    rows[targetIdx] = temp;

    const rebuilt = tableNode.type.create(tableNode.attrs, rows);
    editor.view.dispatch(state.tr.replaceWith(tablePos, tablePos + tableNode.nodeSize, rebuilt));
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2 py-1 print:hidden">
      <span className="mr-1 inline-flex items-center gap-1 text-[13px] font-semibold uppercase tracking-wide text-indigo-700">
        <TablePropertiesIcon className="size-4" />
        Table
      </span>

      <TableActionButton label="Add row above" onClick={() => editor.chain().focus().addRowBefore().run()}>
        <ArrowUpToLineIcon className="size-3.5" />
      </TableActionButton>
      <TableActionButton label="Add row below" onClick={() => editor.chain().focus().addRowAfter().run()}>
        <ArrowDownToLineIcon className="size-3.5" />
      </TableActionButton>
      <TableActionButton label="Move row up" onClick={() => moveCurrentRow(-1)}>
        <ArrowUpIcon className="size-3.5" />
      </TableActionButton>
      <TableActionButton label="Move row down" onClick={() => moveCurrentRow(1)}>
        <ArrowDownIcon className="size-3.5" />
      </TableActionButton>
      <TableActionButton label="Delete row" onClick={() => editor.chain().focus().deleteRow().run()}>
        <Rows2Icon className="size-3.5 text-rose-500" />
      </TableActionButton>

      <Separator orientation="vertical" className="mx-1 h-5 bg-indigo-200" />

      <TableActionButton label="Add column left" onClick={() => editor.chain().focus().addColumnBefore().run()}>
        <ArrowLeftToLineIcon className="size-3.5" />
      </TableActionButton>
      <TableActionButton label="Add column right" onClick={() => editor.chain().focus().addColumnAfter().run()}>
        <ArrowRightToLineIcon className="size-3.5" />
      </TableActionButton>
      <TableActionButton label="Delete column" onClick={() => editor.chain().focus().deleteColumn().run()}>
        <Columns2Icon className="size-3.5 text-rose-500" />
      </TableActionButton>

      <Separator orientation="vertical" className="mx-1 h-5 bg-indigo-200" />

      <TableActionButton
        label="Merge selected cells"
        disabled={!editor.can().mergeCells()}
        onClick={() => editor.chain().focus().mergeCells().run()}
      >
        <MergeIcon className="size-3.5" />
      </TableActionButton>
      <TableActionButton label="Split cell" disabled={!editor.can().splitCell()} onClick={() => editor.chain().focus().splitCell().run()}>
        <SplitIcon className="size-3.5" />
      </TableActionButton>

      <TableActionButton label="Toggle header row" onClick={() => editor.chain().focus().toggleHeaderRow().run()}>
        Header
      </TableActionButton>
      <TableActionButton label="Sort column ascending" onClick={() => sortActiveColumn('asc')}>
        <ArrowUpDownIcon className="size-3.5" /> A–Z
      </TableActionButton>
      <TableActionButton label="Sort column descending" onClick={() => sortActiveColumn('desc')}>
        Z–A
      </TableActionButton>

      <select
        aria-label="Table style theme"
        defaultValue="default"
        onChange={(e) =>
          editor
            .chain()
            .focus()
            .updateAttributes('table', { tableTheme: e.target.value as TableTheme })
            .run()
        }
        className="h-8 rounded border border-indigo-200 bg-white px-2 text-[13px]"
      >
        <option value="default">Default</option>
        <option value="striped">Striped</option>
        <option value="minimal">Minimal</option>
        <option value="accent">Accent</option>
        <option value="gridless">Gridless</option>
      </select>

      <select
        aria-label="Cell vertical alignment"
        defaultValue="top"
        onChange={(e) => editor.chain().focus().setCellAttribute('verticalAlign', e.target.value).run()}
        className="h-8 rounded border border-indigo-200 bg-white px-2 text-[13px]"
      >
        <option value="top">Top</option>
        <option value="middle">Middle</option>
        <option value="bottom">Bottom</option>
      </select>

      <select
        aria-label="Cell border thickness"
        defaultValue="1"
        onChange={(e) => editor.chain().focus().setCellAttribute('borderWidth', e.target.value).run()}
        className="h-8 rounded border border-indigo-200 bg-white px-2 text-[13px]"
      >
        <option value="0">No border</option>
        <option value="1">1px</option>
        <option value="2">2px</option>
        <option value="3">3px</option>
      </select>

      <select
        aria-label="Cell padding"
        defaultValue="6px 8px"
        onChange={(e) => editor.chain().focus().setCellAttribute('cellPadding', e.target.value).run()}
        className="h-8 rounded border border-indigo-200 bg-white px-2 text-[13px]"
      >
        <option value="3px 6px">Compact</option>
        <option value="6px 8px">Normal</option>
        <option value="12px 14px">Spacious</option>
      </select>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="Cell shading"
            aria-label="Cell shading"
            className="flex h-8 items-center gap-1 rounded-sm px-2 text-[13.5px] font-medium text-slate-700 hover:bg-slate-200/70"
          >
            <PaintBucketIcon className="size-4" />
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

      <TableActionButton label="Delete table" destructive onClick={() => editor.chain().focus().deleteTable().run()}>
        <Trash2Icon className="size-3.5" />
      </TableActionButton>
    </div>
  );
};
