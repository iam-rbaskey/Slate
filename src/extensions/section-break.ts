import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    sectionBreak: {
      insertSectionBreak: (attrs?: { orientation?: 'portrait' | 'landscape'; columns?: 1 | 2 | 3 }) => ReturnType;
    };
  }
}

export const SectionBreakExtension = Node.create({
  name: 'sectionBreak',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      orientation: {
        default: 'portrait',
        parseHTML: (el) => (el.getAttribute('data-orientation') as 'portrait' | 'landscape' | null) || 'portrait',
        renderHTML: (attrs) => ({ 'data-orientation': attrs.orientation || 'portrait' }),
      },
      columns: {
        default: 1,
        parseHTML: (el) => Number.parseInt(el.getAttribute('data-columns') || '1', 10) || 1,
        renderHTML: (attrs) => ({ 'data-columns': String(attrs.columns || 1) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="section-break"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const orient = String(HTMLAttributes['data-orientation'] || 'portrait');
    const cols = Number(HTMLAttributes['data-columns'] || 1);
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'section-break',
        'data-label': `Section Break · ${orient === 'landscape' ? 'Landscape' : 'Portrait'} · ${cols} ${cols === 1 ? 'col' : 'cols'}`,
        class: 'section-break',
      }),
    ];
  },

  addCommands() {
    return {
      insertSectionBreak:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              orientation: attrs.orientation ?? 'portrait',
              columns: attrs.columns ?? 1,
            },
          }),
    };
  },
});
