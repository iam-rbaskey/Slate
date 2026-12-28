import { Mark, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    bookmark: {
      setBookmark: (name: string) => ReturnType;
      removeBookmark: () => ReturnType;
    };
  }
}

export const BookmarkMark = Mark.create({
  name: 'bookmark',
  inclusive: false,

  addAttributes() {
    return {
      bookmarkId: {
        default: '',
        parseHTML: (el) => el.getAttribute('id') || el.getAttribute('data-bookmark') || '',
        renderHTML: (attrs) => (attrs.bookmarkId ? { id: attrs.bookmarkId, 'data-bookmark': attrs.bookmarkId } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-bookmark]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'doc-bookmark' }), 0];
  },

  addCommands() {
    return {
      setBookmark:
        (name) =>
        ({ commands }) => {
          const slug =
            name
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9-]+/g, '-') || `bm-${Date.now()}`;
          return commands.setMark(this.name, { bookmarkId: slug });
        },
      removeBookmark:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    };
  },
});
