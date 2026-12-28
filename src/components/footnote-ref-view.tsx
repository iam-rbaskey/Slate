'use client';

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { useMemo } from 'react';

import { useEditorStore } from '@/store/use-editor-store';

export const FootnoteRefView = ({ editor, node, getPos }: NodeViewProps) => {
  const version = useEditorStore((state) => state.version);
  const noteId = String(node.attrs.noteId ?? '');

  const index = useMemo(() => {
    void version;
    const myPos = typeof getPos === 'function' ? getPos() : -1;
    let num = 0;
    let found = 1;
    editor.state.doc.descendants((n, pos) => {
      if (n.type.name === 'footnoteRef') {
        num++;
        if (pos === myPos || (myPos === -1 && n.attrs.noteId === noteId)) {
          found = num;
        }
      }
    });
    return found;
  }, [editor, getPos, noteId, version]);

  const jumpToNote = () => {
    const target = document.getElementById(`note-${noteId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus();
    }
  };

  return (
    <NodeViewWrapper as="sup" contentEditable={false} className="inline">
      <button
        type="button"
        id={`ref-${noteId}`}
        onClick={jumpToNote}
        title="Jump to footnote"
        className="mx-0.5 cursor-pointer rounded bg-indigo-50 px-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100"
      >
        [{index}]
      </button>
    </NodeViewWrapper>
  );
};
