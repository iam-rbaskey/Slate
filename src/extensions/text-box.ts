import { Node, mergeAttributes } from '@tiptap/core';

export type TextBoxAlign = 'inline' | 'left' | 'right' | 'center';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textBox: {
      insertTextBox: (align?: TextBoxAlign) => ReturnType;
    };
  }
}

export const TextBoxExtension = Node.create({
  name: 'textBox',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      align: {
        default: 'inline' as TextBoxAlign,
        parseHTML: (el) => (el.getAttribute('data-align') as TextBoxAlign | null) || 'inline',
        renderHTML: (attrs) => ({ 'data-align': attrs.align || 'inline' }),
      },
      bgColor: {
        default: '#f8fafc',
        parseHTML: (el) => el.getAttribute('data-bg') || '#f8fafc',
        renderHTML: (attrs) => ({ 'data-bg': attrs.bgColor || '#f8fafc' }),
      },
      borderColor: {
        default: '#94a3b8',
        parseHTML: (el) => el.getAttribute('data-border') || '#94a3b8',
        renderHTML: (attrs) => ({ 'data-border': attrs.borderColor || '#94a3b8' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="text-box"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const align = (HTMLAttributes['data-align'] as TextBoxAlign) || 'inline';
    const bg = String(HTMLAttributes['data-bg'] || '#f8fafc');
    const border = String(HTMLAttributes['data-border'] || '#94a3b8');
    const floatCss =
      align === 'left'
        ? 'float: left; width: 42%; margin: 0.25rem 1rem 0.5rem 0;'
        : align === 'right'
          ? 'float: right; width: 42%; margin: 0.25rem 0 0.5rem 1rem;'
          : align === 'center'
            ? 'width: 70%; margin: 1rem auto;'
            : 'margin: 0.75rem 0;';

    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'text-box',
        class: 'doc-text-box',
        style: `background-color: ${bg}; border: 1.5px solid ${border}; ${floatCss}`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertTextBox:
        (align = 'inline') =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { align },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Text box content...' }] }],
          }),
    };
  },
});
