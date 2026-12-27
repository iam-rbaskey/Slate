import { Extension } from '@tiptap/core';

export type ParagraphBoxStyle = 'none' | 'border' | 'callout';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    paragraphFormatting: {
      indent: () => ReturnType;
      outdent: () => ReturnType;
      toggleFirstLineIndent: () => ReturnType;
      setParagraphSpacing: (spacing: { before?: number; after?: number }) => ReturnType;
      setParagraphBoxStyle: (style: ParagraphBoxStyle) => ReturnType;
      setListStyleType: (listName: 'bulletList' | 'orderedList', listStyleType: string) => ReturnType;
      setLetterSpacing: (spacing: string) => ReturnType;
    };
  }
}

const MAX_INDENT = 8;
const INDENT_STEP_PX = 36;

export const ParagraphFormattingExtension = Extension.create({
  name: 'paragraphFormatting',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const raw = Number.parseInt(element.getAttribute('data-indent') || '0', 10);
              return Number.isFinite(raw) ? Math.max(0, Math.min(MAX_INDENT, raw)) : 0;
            },
            renderHTML: (attributes) => {
              const level = (attributes.indent as number) || 0;
              if (level <= 0) return {};
              return {
                'data-indent': String(level),
                style: `margin-left: ${level * INDENT_STEP_PX}px`,
              };
            },
          },
          firstLineIndent: {
            default: false,
            parseHTML: (element) => element.getAttribute('data-first-indent') === 'true',
            renderHTML: (attributes) => {
              if (!attributes.firstLineIndent) return {};
              return {
                'data-first-indent': 'true',
                style: 'text-indent: 36px',
              };
            },
          },
          spaceBefore: {
            default: null,
            parseHTML: (element) => {
              const raw = element.style.marginTop;
              return raw ? Number.parseFloat(raw) : null;
            },
            renderHTML: (attributes) => {
              const value = attributes.spaceBefore as number | null;
              if (value === null || value === undefined || value === 0) return {};
              return { style: `margin-top: ${value}pt` };
            },
          },
          spaceAfter: {
            default: null,
            parseHTML: (element) => {
              const raw = element.style.marginBottom;
              return raw ? Number.parseFloat(raw) : null;
            },
            renderHTML: (attributes) => {
              const value = attributes.spaceAfter as number | null;
              if (value === null || value === undefined || value === 0) return {};
              return { style: `margin-bottom: ${value}pt` };
            },
          },
          boxStyle: {
            default: 'none',
            parseHTML: (element) => (element.getAttribute('data-box-style') as ParagraphBoxStyle | null) || 'none',
            renderHTML: (attributes) => {
              const box = attributes.boxStyle as ParagraphBoxStyle;
              if (!box || box === 'none') return {};
              return { 'data-box-style': box };
            },
          },
        },
      },
      {
        types: ['bulletList', 'orderedList'],
        attributes: {
          listStyleType: {
            default: null,
            parseHTML: (element) => element.style.listStyleType || element.getAttribute('data-list-style') || null,
            renderHTML: (attributes) => {
              const value = attributes.listStyleType as string | null;
              if (!value) return {};
              return {
                'data-list-style': value,
                style: `list-style-type: ${value}`,
              };
            },
          },
        },
      },
      {
        types: ['textStyle'],
        attributes: {
          letterSpacing: {
            default: null,
            parseHTML: (element) => element.style.letterSpacing || null,
            renderHTML: (attributes) => {
              const value = attributes.letterSpacing as string | null;
              if (!value || value === 'normal') return {};
              return { style: `letter-spacing: ${value}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      indent:
        () =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              const current = (node.attrs.indent as number) || 0;
              if (current < MAX_INDENT) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: current + 1 });
                changed = true;
              }
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      outdent:
        () =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              const current = (node.attrs.indent as number) || 0;
              if (current > 0) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: current - 1 });
                changed = true;
              }
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      toggleFirstLineIndent:
        () =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, firstLineIndent: !node.attrs.firstLineIndent });
              changed = true;
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      setParagraphSpacing:
        ({ before, after }) =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                ...(before !== undefined ? { spaceBefore: before } : {}),
                ...(after !== undefined ? { spaceAfter: after } : {}),
              });
              changed = true;
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      setParagraphBoxStyle:
        (boxStyle) =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, boxStyle });
              changed = true;
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      setListStyleType:
        (listName, listStyleType) =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === listName) {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, listStyleType });
              changed = true;
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      setLetterSpacing:
        (letterSpacing) =>
        ({ chain }) =>
          chain().setMark('textStyle', { letterSpacing }).run(),
    };
  },

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (this.editor.isActive('codeBlock') || this.editor.isActive('bulletList') || this.editor.isActive('orderedList')) {
          return false;
        }
        return this.editor.commands.indent();
      },
      'Shift-Tab': () => {
        if (this.editor.isActive('codeBlock') || this.editor.isActive('bulletList') || this.editor.isActive('orderedList')) {
          return false;
        }
        return this.editor.commands.outdent();
      },
    };
  },
});
