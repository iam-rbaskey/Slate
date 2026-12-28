import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { EmbedNodeView } from '@/components/embed-view';
import { parseEmbedUrl } from '@/lib/embed-utils';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    embedBlock: {
      insertEmbed: (url: string, label?: string) => ReturnType;
    };
  }
}

export const EmbedBlockExtension = Node.create({
  name: 'embedBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      url: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-url') || '',
        renderHTML: (attrs) => ({ 'data-url': attrs.url || '' }),
      },
      label: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-label') || '',
        renderHTML: (attrs) => ({ 'data-label': attrs.label || '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="embed-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'embed-block', class: 'embed-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(EmbedNodeView);
  },

  addCommands() {
    return {
      insertEmbed:
        (rawUrl, label = '') =>
        ({ commands }) => {
          const parsed = parseEmbedUrl(rawUrl);
          if (!parsed) return false;
          return commands.insertContent({
            type: this.name,
            attrs: { url: parsed.originalUrl, label: label.trim() || parsed.domain },
          });
        },
    };
  },
});
