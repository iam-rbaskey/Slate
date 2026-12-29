'use client';

import { ArrowDownIcon, ArrowUpIcon, CopyIcon, GripVerticalIcon, Trash2Icon } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useEditorStore } from '@/store/use-editor-store';

/**
 * Compact Notion-style block handle (⋮⋮) anchored in the left margin of the active top-level block.
 * Lets users reorder blocks up/down, duplicate, delete, or convert ("Turn into") another block type.
 */
export const BlockHandle = () => {
  const editor = useEditorStore((state) => state.editor);
  useEditorStore((state) => state.version);

  if (!editor || editor.isDestroyed) return null;

  const { $from } = editor.state.selection;
  if ($from.depth < 1) return null;

  const blockPos = $from.before(1);
  const blockNode = editor.state.doc.nodeAt(blockPos);
  if (!blockNode) return null;

  const moveBlock = (direction: -1 | 1) => {
    const doc = editor.state.doc;
    const index = $from.index(0);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= doc.childCount) return;

    const children = [];
    for (let i = 0; i < doc.childCount; i++) children.push(doc.child(i));
    const temp = children[index];
    children[index] = children[targetIndex];
    children[targetIndex] = temp;

    const nextDoc = doc.type.create(doc.attrs, children);
    editor.view.dispatch(editor.state.tr.replaceWith(0, doc.content.size, nextDoc.content));
  };

  const duplicateBlock = () => {
    const copyPos = blockPos + blockNode.nodeSize;
    editor.view.dispatch(editor.state.tr.insert(copyPos, blockNode.copy(blockNode.content)));
  };

  const deleteBlock = () => {
    editor.view.dispatch(editor.state.tr.delete(blockPos, blockPos + blockNode.nodeSize));
  };

  return (
    <div className="absolute -left-8 top-1 z-[4] hidden sm:block print:hidden">
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="Block actions (reorder, duplicate, turn into)"
            aria-label="Block actions"
            onMouseDown={(e) => e.preventDefault()}
            className="flex size-6 items-center justify-center rounded text-slate-400 opacity-50 transition hover:bg-slate-200 hover:text-slate-700 hover:opacity-100"
          >
            <GripVerticalIcon className="size-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44 text-xs">
          <DropdownMenuLabel className="text-[10px] uppercase text-slate-400">Active block</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => moveBlock(-1)}>
            <ArrowUpIcon className="size-3.5" /> Move up
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => moveBlock(1)}>
            <ArrowDownIcon className="size-3.5" /> Move down
          </DropdownMenuItem>
          <DropdownMenuItem onClick={duplicateBlock}>
            <CopyIcon className="size-3.5" /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-[10px] uppercase text-slate-400">Turn into</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => editor.chain().focus().setParagraph().run()}>Paragraph</DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>Heading 1</DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>Heading 2</DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>Heading 3</DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor.chain().focus().toggleBulletList().run()}>Bullet list</DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor.chain().focus().toggleOrderedList().run()}>Numbered list</DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor.chain().focus().toggleBlockquote().run()}>Blockquote</DropdownMenuItem>
          <DropdownMenuItem onClick={() => editor.chain().focus().insertCallout('tip').run()}>Callout box</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={deleteBlock} className="text-rose-600 focus:text-rose-600">
            <Trash2Icon className="size-3.5" /> Delete block
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
