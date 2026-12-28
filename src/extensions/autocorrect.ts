import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';

import { loadAutoCorrectRules } from '@/lib/proofing';

/**
 * Lightweight AutoCorrect & smart-typography plugin:
 * replaces -- with —, ... with …, (c) with ©, arrows, common typos, and smart quotes.
 * Disabled inside code blocks.
 */
export const AutoCorrectExtension = Extension.create({
  name: 'autoCorrect',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('autoCorrect'),
        props: {
          handleTextInput(view, from, to, text) {
            if (from !== to) return false;
            const $pos = view.state.doc.resolve(from);
            if ($pos.parent.type.name === 'codeBlock') return false;

            const textBefore = $pos.parent.textBetween(Math.max(0, $pos.parentOffset - 24), $pos.parentOffset, '\0', '\0');

            // Smart curly double quotes
            if (text === '"') {
              const isOpening = textBefore.length === 0 || /[\s([{-]$/.test(textBefore);
              view.dispatch(view.state.tr.insertText(isOpening ? '“' : '”', from, to));
              return true;
            }

            // Punctuation shortcuts checked immediately
            const candidate = textBefore + text;
            const rules = loadAutoCorrectRules();

            for (const rule of rules) {
              const isSymbolRule = /[^a-z]/i.test(rule.trigger);
              if (isSymbolRule && candidate.endsWith(rule.trigger)) {
                const start = from - (rule.trigger.length - text.length);
                view.dispatch(view.state.tr.insertText(rule.replacement, start, to));
                return true;
              }
            }

            // Word rules fire when pressing Space
            if (text === ' ') {
              for (const rule of rules) {
                const isWordRule = /^[a-z]+$/i.test(rule.trigger);
                if (!isWordRule) continue;
                const regex = new RegExp(`(?:^|\\s)(${rule.trigger})$`, 'i');
                const match = textBefore.match(regex);
                if (match) {
                  const raw = match[1];
                  const isCap = raw[0] === raw[0].toUpperCase();
                  const replacement = isCap ? rule.replacement[0].toUpperCase() + rule.replacement.slice(1) : rule.replacement;
                  const start = from - raw.length;
                  view.dispatch(view.state.tr.insertText(`${replacement} `, start, to));
                  return true;
                }
              }
            }

            return false;
          },
        },
      }),
    ];
  },
});
