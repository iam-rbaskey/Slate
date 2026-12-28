import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { MathNodeView } from '@/components/math-view';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mathBlock: {
      insertMathBlock: (latex?: string) => ReturnType;
      insertMathInline: (latex?: string) => ReturnType;
    };
  }
}

export const MathBlockExtension = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: 'E = mc^2',
        parseHTML: (el) => el.getAttribute('data-latex') || el.textContent || 'E = mc^2',
        renderHTML: (attrs) => ({ 'data-latex': attrs.latex || 'E = mc^2' }),
      },
      displayMode: {
        default: true,
        parseHTML: (el) => el.getAttribute('data-display') !== 'false',
        renderHTML: (attrs) => ({ 'data-display': String(attrs.displayMode !== false) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="math-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'math-block', class: 'math-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathNodeView);
  },

  addCommands() {
    return {
      insertMathBlock:
        (latex = '\\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}') =>
        ({ commands }) =>
          commands.insertContent({ type: 'mathBlock', attrs: { latex, displayMode: true } }),
      insertMathInline:
        (latex = 'x^2 + y^2 = r^2') =>
        ({ commands }) =>
          commands.insertContent({ type: 'mathInline', attrs: { latex, displayMode: false } }),
    };
  },
});

export const MathInlineExtension = Node.create({
  name: 'mathInline',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: 'a^2 + b^2 = c^2',
        parseHTML: (el) => el.getAttribute('data-latex') || el.textContent || 'a^2 + b^2 = c^2',
        renderHTML: (attrs) => ({ 'data-latex': attrs.latex || 'a^2 + b^2 = c^2' }),
      },
      displayMode: {
        default: false,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-type="math-inline"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-type': 'math-inline', class: 'math-inline' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathNodeView);
  },
});
