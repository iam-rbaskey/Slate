import { Node, mergeAttributes } from '@tiptap/core';

export type CalloutTone = 'info' | 'tip' | 'warning' | 'success' | 'note';

export const CALLOUT_PRESETS: Record<CalloutTone, { icon: string; label: string; bg: string; border: string; text: string }> = {
  info: { icon: 'ℹ️', label: 'Info', bg: '#eff6ff', border: '#3b82f6', text: '#1e3a8a' },
  tip: { icon: '💡', label: 'Tip', bg: '#fefce8', border: '#eab308', text: '#713f12' },
  warning: { icon: '⚠️', label: 'Warning', bg: '#fff7ed', border: '#f97316', text: '#7c2d12' },
  success: { icon: '✅', label: 'Success', bg: '#f0fdf4', border: '#22c55e', text: '#14532d' },
  note: { icon: '📝', label: 'Note', bg: '#f5f3ff', border: '#6366f1', text: '#312e81' },
};

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    calloutBlock: {
      insertCallout: (tone?: CalloutTone) => ReturnType;
    };
  }
}

export const CalloutBlockExtension = Node.create({
  name: 'calloutBlock',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      tone: {
        default: 'tip' as CalloutTone,
        parseHTML: (el) => (el.getAttribute('data-tone') as CalloutTone | null) || 'tip',
        renderHTML: (attrs) => ({ 'data-tone': attrs.tone || 'tip' }),
      },
      icon: {
        default: '💡',
        parseHTML: (el) => el.getAttribute('data-icon') || CALLOUT_PRESETS[(el.getAttribute('data-tone') as CalloutTone) || 'tip'].icon,
        renderHTML: (attrs) => ({ 'data-icon': attrs.icon || '💡' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout-block"]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const tone = (node.attrs.tone as CalloutTone) || 'tip';
    const preset = CALLOUT_PRESETS[tone] ?? CALLOUT_PRESETS.tip;
    const icon = String(node.attrs.icon || preset.icon);

    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'callout-block',
        class: 'notion-callout',
        style: `background-color: ${preset.bg}; border-left: 4px solid ${preset.border}; color: ${preset.text};`,
      }),
      ['span', { class: 'notion-callout-icon', contenteditable: 'false' }, icon],
      ['div', { class: 'notion-callout-body' }, 0],
    ];
  },

  addCommands() {
    return {
      insertCallout:
        (tone = 'tip') =>
        ({ commands }) => {
          const preset = CALLOUT_PRESETS[tone] ?? CALLOUT_PRESETS.tip;
          return commands.insertContent({
            type: this.name,
            attrs: { tone, icon: preset.icon },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: `${preset.label}: write something helpful here.` }] }],
          });
        },
    };
  },
});
