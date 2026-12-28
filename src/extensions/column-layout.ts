import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    columnLayout: {
      insertColumns: (count?: 2 | 3) => ReturnType;
    };
  }
}

export const ColumnNode = Node.create({
  name: 'column',
  group: 'columnItem',
  content: 'block+',
  isolating: true,

  parseHTML() {
    return [{ tag: 'div[data-type="column"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'column', class: 'notion-column' }), 0];
  },
});

export const ColumnGroupExtension = Node.create({
  name: 'columnGroup',
  group: 'block',
  content: 'column{2,4}',
  defining: true,

  addAttributes() {
    return {
      columns: {
        default: 2,
        parseHTML: (el) => {
          const raw = Number.parseInt(el.getAttribute('data-columns') || '2', 10);
          return raw >= 2 && raw <= 4 ? raw : 2;
        },
        renderHTML: (attrs) => ({ 'data-columns': String(attrs.columns || 2) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="column-group"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const count = Number(node.attrs.columns) || 2;
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'column-group',
        class: 'notion-column-group',
        style: `grid-template-columns: repeat(${count}, minmax(0, 1fr));`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertColumns:
        (count = 2) =>
        ({ commands }) => {
          const cols = Array.from({ length: count }, (_, idx) => ({
            type: 'column',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: `Column ${idx + 1}` }] }],
          }));
          return commands.insertContent({
            type: this.name,
            attrs: { columns: count },
            content: cols,
          });
        },
    };
  },
});
