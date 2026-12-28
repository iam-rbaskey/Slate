import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    toggleSection: {
      insertToggleSection: (summary?: string) => ReturnType;
    };
  }
}

export const ToggleSectionExtension = Node.create({
  name: 'toggleSection',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      summary: {
        default: 'Collapsible section title',
        parseHTML: (el) => el.querySelector(':scope > summary')?.textContent || el.getAttribute('data-summary') || 'Collapsible section',
        renderHTML: (attrs) => ({ 'data-summary': attrs.summary || 'Collapsible section' }),
      },
      open: {
        default: true,
        parseHTML: (el) => el.hasAttribute('open'),
        renderHTML: (attrs) => (attrs.open ? { open: '' } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'details' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'details',
      mergeAttributes(HTMLAttributes, { class: 'toggle-section' }),
      ['summary', { contenteditable: 'false' }, String(node.attrs.summary || 'Collapsible section')],
      ['div', { class: 'toggle-body' }, 0],
    ];
  },

  addCommands() {
    return {
      insertToggleSection:
        (summary = 'Click to expand section') =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { summary, open: true },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hidden details go here.' }] }],
          }),
    };
  },
});
