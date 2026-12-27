import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface SearchOptionsState {
  searchTerm: string;
  matchCase: boolean;
  wholeWord: boolean;
  currentIndex: number;
  results: { from: number; to: number }[];
}

export const findReplacePluginKey = new PluginKey<SearchOptionsState>('findReplace');

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatches(doc: ProseMirrorNode, searchTerm: string, matchCase: boolean, wholeWord: boolean): { from: number; to: number }[] {
  if (!searchTerm) return [];

  const flags = matchCase ? 'g' : 'gi';
  const pattern = wholeWord ? `\\b${escapeRegExp(searchTerm)}\\b` : escapeRegExp(searchTerm);
  const regex = new RegExp(pattern, flags);
  const results: { from: number; to: number }[] = [];

  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(node.text)) !== null) {
      if (match[0].length === 0) break;
      results.push({ from: pos + match.index, to: pos + match.index + match[0].length });
    }
  });

  return results;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    findReplace: {
      setSearchOptions: (options: { searchTerm?: string; matchCase?: boolean; wholeWord?: boolean }) => ReturnType;
      nextSearchResult: () => ReturnType;
      previousSearchResult: () => ReturnType;
      replaceCurrentResult: (replacement: string) => ReturnType;
      replaceAllResults: (replacement: string) => ReturnType;
      clearSearch: () => ReturnType;
    };
  }
}

export const FindReplaceExtension = Extension.create({
  name: 'findReplace',

  addProseMirrorPlugins() {
    return [
      new Plugin<SearchOptionsState>({
        key: findReplacePluginKey,
        state: {
          init: () => ({ searchTerm: '', matchCase: false, wholeWord: false, currentIndex: 0, results: [] }),
          apply(tr, prev, _oldState, newState) {
            const meta = tr.getMeta(findReplacePluginKey) as Partial<SearchOptionsState> | undefined;
            if (meta) {
              const searchTerm = meta.searchTerm ?? prev.searchTerm;
              const matchCase = meta.matchCase ?? prev.matchCase;
              const wholeWord = meta.wholeWord ?? prev.wholeWord;
              const results = findMatches(newState.doc, searchTerm, matchCase, wholeWord);
              const requestedIndex = meta.currentIndex ?? 0;
              const currentIndex = results.length === 0 ? 0 : ((requestedIndex % results.length) + results.length) % results.length;
              return { searchTerm, matchCase, wholeWord, currentIndex, results };
            }
            if (tr.docChanged && prev.searchTerm) {
              const results = findMatches(newState.doc, prev.searchTerm, prev.matchCase, prev.wholeWord);
              const currentIndex = results.length === 0 ? 0 : Math.min(prev.currentIndex, results.length - 1);
              return { ...prev, results, currentIndex };
            }
            return prev;
          },
        },
        props: {
          decorations(state) {
            const pluginState = findReplacePluginKey.getState(state);
            if (!pluginState || pluginState.results.length === 0) return DecorationSet.empty;

            const decorations = pluginState.results.map((range, idx) =>
              Decoration.inline(range.from, range.to, {
                class: idx === pluginState.currentIndex ? 'search-result-active' : 'search-result',
              }),
            );
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },

  addCommands() {
    return {
      setSearchOptions:
        (options) =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(findReplacePluginKey, { ...options, currentIndex: 0 });
            dispatch(tr);
          }
          return true;
        },
      nextSearchResult:
        () =>
        ({ tr, state, dispatch }) => {
          const current = findReplacePluginKey.getState(state);
          if (!current || current.results.length === 0) return false;
          const nextIndex = (current.currentIndex + 1) % current.results.length;
          if (dispatch) {
            tr.setMeta(findReplacePluginKey, { currentIndex: nextIndex });
            dispatch(tr);
          }
          return true;
        },
      previousSearchResult:
        () =>
        ({ tr, state, dispatch }) => {
          const current = findReplacePluginKey.getState(state);
          if (!current || current.results.length === 0) return false;
          const prevIndex = (current.currentIndex - 1 + current.results.length) % current.results.length;
          if (dispatch) {
            tr.setMeta(findReplacePluginKey, { currentIndex: prevIndex });
            dispatch(tr);
          }
          return true;
        },
      replaceCurrentResult:
        (replacement) =>
        ({ tr, state, dispatch }) => {
          const current = findReplacePluginKey.getState(state);
          if (!current || current.results.length === 0) return false;
          const match = current.results[current.currentIndex];
          if (!match) return false;
          if (dispatch) {
            tr.insertText(replacement, match.from, match.to);
            dispatch(tr);
          }
          return true;
        },
      replaceAllResults:
        (replacement) =>
        ({ tr, state, dispatch }) => {
          const current = findReplacePluginKey.getState(state);
          if (!current || current.results.length === 0) return false;
          if (dispatch) {
            for (let i = current.results.length - 1; i >= 0; i--) {
              const { from, to } = current.results[i];
              tr.insertText(replacement, from, to);
            }
            dispatch(tr);
          }
          return true;
        },
      clearSearch:
        () =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(findReplacePluginKey, { searchTerm: '', currentIndex: 0 });
            dispatch(tr);
          }
          return true;
        },
    };
  },
});
