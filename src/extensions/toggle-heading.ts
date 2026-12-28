import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    toggleHeading: {
      insertToggleHeading: (level?: 1 | 2 | 3, title?: string) => ReturnType;
    };
  }
}

export const ToggleHeadingExtension = Node.create({
  name: 'toggleHeading',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      level: {
        default: 2,
        parseHTML: (el) => Number.parseInt(el.getAttribute('data-level') || '2', 10) || 2,
        renderHTML: (attrs) => ({ 'data-level': String(attrs.level || 2) }),
      },
      title: {
        default: 'Toggle heading',
        parseHTML: (el) => el.querySelector(':scope > summary')?.textContent || el.getAttribute('data-title') || 'Toggle heading',
        renderHTML: (attrs) => ({ 'data-title': attrs.title || 'Toggle heading' }),
      },
      open: {
        default: true,
        parseHTML: (el) => el.hasAttribute('open'),
        renderHTML: (attrs) => (attrs.open ? { open: '' } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'details[data-type="toggle-heading"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const level = Number(node.attrs.level) || 2;
    return [
      'details',
      mergeAttributes(HTMLAttributes, { 'data-type': 'toggle-heading', class: `toggle-heading toggle-h${level}` }),
      ['summary', { contenteditable: 'false' }, String(node.attrs.title || 'Toggle heading')],
      ['div', { class: 'toggle-body' }, 0],
    ];
  },

  addCommands() {
    return {
      insertToggleHeading:
        (level = 2, title = 'Collapsible heading') =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { level, title, open: true },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Section content goes here.' }] }],
          }),
    };
  },
});
