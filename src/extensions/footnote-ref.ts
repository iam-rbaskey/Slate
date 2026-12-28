import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { FootnoteRefView } from '@/components/footnote-ref-view';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    footnoteRef: {
      insertFootnoteRef: (noteId: string) => ReturnType;
    };
  }
}

export const FootnoteRefExtension = Node.create({
  name: 'footnoteRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      noteId: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-note-id') || '',
        renderHTML: (attrs) => ({ 'data-note-id': attrs.noteId || '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'sup[data-type="footnote-ref"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['sup', mergeAttributes(HTMLAttributes, { 'data-type': 'footnote-ref', class: 'footnote-ref' }), '†'];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FootnoteRefView);
  },

  addCommands() {
    return {
      insertFootnoteRef:
        (noteId) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { noteId },
          }),
    };
  },
});
