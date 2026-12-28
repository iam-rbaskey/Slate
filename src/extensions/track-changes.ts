import { Extension, Mark, mergeAttributes } from '@tiptap/core';
import { Plugin, PluginKey, Selection } from '@tiptap/pm/state';

export const InsertionMark = Mark.create({
  name: 'trackInsert',
  inclusive: true,
  excludes: 'trackDelete',

  addAttributes() {
    return {
      author: {
        default: 'You',
        parseHTML: (el) => el.getAttribute('data-author') || 'You',
        renderHTML: (attrs) => ({ 'data-author': attrs.author || 'You' }),
      },
      timestamp: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-ts') || null,
        renderHTML: (attrs) => (attrs.timestamp ? { 'data-ts': attrs.timestamp } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-track-insert]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-track-insert': 'true',
        class: 'track-insert',
        title: `Suggested addition by ${HTMLAttributes['data-author'] || 'You'}`,
      }),
      0,
    ];
  },
});

export const DeletionMark = Mark.create({
  name: 'trackDelete',
  inclusive: false,
  excludes: 'trackInsert',

  addAttributes() {
    return {
      author: {
        default: 'You',
        parseHTML: (el) => el.getAttribute('data-author') || 'You',
        renderHTML: (attrs) => ({ 'data-author': attrs.author || 'You' }),
      },
      timestamp: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-ts') || null,
        renderHTML: (attrs) => (attrs.timestamp ? { 'data-ts': attrs.timestamp } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-track-delete]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-track-delete': 'true',
        class: 'track-delete',
        title: `Suggested removal by ${HTMLAttributes['data-author'] || 'You'}`,
      }),
      0,
    ];
  },
});

export interface TrackChangesStorage {
  suggesting: boolean;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    trackChanges: {
      setSuggestingMode: (enabled: boolean) => ReturnType;
      acceptAllChanges: () => ReturnType;
      rejectAllChanges: () => ReturnType;
      acceptSelectedChange: () => ReturnType;
      rejectSelectedChange: () => ReturnType;
    };
  }
}

export const trackChangesPluginKey = new PluginKey('trackChanges');

export function countTrackedChanges(doc: {
  descendants: (cb: (node: { isText: boolean; marks: readonly { type: { name: string } }[] }) => void) => void;
}): number {
  let count = 0;
  doc.descendants((node) => {
    if (!node.isText) return;
    if (node.marks.some((m) => m.type.name === 'trackInsert' || m.type.name === 'trackDelete')) {
      count++;
    }
  });
  return count;
}

export const TrackChangesExtension = Extension.create<Record<string, never>, TrackChangesStorage>({
  name: 'trackChanges',

  addStorage() {
    return {
      suggesting: false,
    };
  },

  addCommands() {
    return {
      setSuggestingMode:
        (enabled) =>
        ({ editor }) => {
          this.storage.suggesting = enabled;
          editor.view.dispatch(editor.state.tr.setMeta(trackChangesPluginKey, { suggesting: enabled }));
          return true;
        },
      acceptAllChanges:
        () =>
        ({ state, tr, dispatch }) => {
          const insertType = state.schema.marks.trackInsert;
          const deleteType = state.schema.marks.trackDelete;
          if (!insertType || !deleteType) return false;

          const rangesToDelete: Array<{ from: number; to: number }> = [];
          state.doc.descendants((node, pos) => {
            if (!node.isText) return;
            if (node.marks.some((m) => m.type === deleteType)) {
              rangesToDelete.push({ from: pos, to: pos + node.nodeSize });
            } else if (node.marks.some((m) => m.type === insertType)) {
              tr.removeMark(pos, pos + node.nodeSize, insertType);
            }
          });

          // Remove deletions back-to-front so positions stay accurate.
          for (let i = rangesToDelete.length - 1; i >= 0; i--) {
            tr.delete(rangesToDelete[i].from, rangesToDelete[i].to);
          }

          if (dispatch) dispatch(tr);
          return true;
        },
      rejectAllChanges:
        () =>
        ({ state, tr, dispatch }) => {
          const insertType = state.schema.marks.trackInsert;
          const deleteType = state.schema.marks.trackDelete;
          if (!insertType || !deleteType) return false;

          const rangesToDelete: Array<{ from: number; to: number }> = [];
          state.doc.descendants((node, pos) => {
            if (!node.isText) return;
            if (node.marks.some((m) => m.type === insertType)) {
              rangesToDelete.push({ from: pos, to: pos + node.nodeSize });
            } else if (node.marks.some((m) => m.type === deleteType)) {
              tr.removeMark(pos, pos + node.nodeSize, deleteType);
            }
          });

          for (let i = rangesToDelete.length - 1; i >= 0; i--) {
            tr.delete(rangesToDelete[i].from, rangesToDelete[i].to);
          }

          if (dispatch) dispatch(tr);
          return true;
        },
      acceptSelectedChange:
        () =>
        ({ state, tr, dispatch }) => {
          const { from, to, empty } = state.selection;
          const insertType = state.schema.marks.trackInsert;
          const deleteType = state.schema.marks.trackDelete;
          if (!insertType || !deleteType) return false;

          const searchFrom = empty ? Math.max(0, from - 1) : from;
          const searchTo = empty ? Math.min(state.doc.content.size, to + 1) : to;
          const delRanges: Array<{ from: number; to: number }> = [];
          let changed = false;

          state.doc.nodesBetween(searchFrom, searchTo, (node, pos) => {
            if (!node.isText) return;
            const nodeEnd = pos + node.nodeSize;
            if (node.marks.some((m) => m.type === deleteType)) {
              delRanges.push({ from: pos, to: nodeEnd });
              changed = true;
            } else if (node.marks.some((m) => m.type === insertType)) {
              tr.removeMark(pos, nodeEnd, insertType);
              changed = true;
            }
          });

          for (let i = delRanges.length - 1; i >= 0; i--) {
            tr.delete(delRanges[i].from, delRanges[i].to);
          }

          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      rejectSelectedChange:
        () =>
        ({ state, tr, dispatch }) => {
          const { from, to, empty } = state.selection;
          const insertType = state.schema.marks.trackInsert;
          const deleteType = state.schema.marks.trackDelete;
          if (!insertType || !deleteType) return false;

          const searchFrom = empty ? Math.max(0, from - 1) : from;
          const searchTo = empty ? Math.min(state.doc.content.size, to + 1) : to;
          const delRanges: Array<{ from: number; to: number }> = [];
          let changed = false;

          state.doc.nodesBetween(searchFrom, searchTo, (node, pos) => {
            if (!node.isText) return;
            const nodeEnd = pos + node.nodeSize;
            if (node.marks.some((m) => m.type === insertType)) {
              delRanges.push({ from: pos, to: nodeEnd });
              changed = true;
            } else if (node.marks.some((m) => m.type === deleteType)) {
              tr.removeMark(pos, nodeEnd, deleteType);
              changed = true;
            }
          });

          for (let i = delRanges.length - 1; i >= 0; i--) {
            tr.delete(delRanges[i].from, delRanges[i].to);
          }

          if (changed && dispatch) dispatch(tr);
          return changed;
        },
    };
  },

  addProseMirrorPlugins() {
    const getSuggesting = () => this.storage.suggesting;

    return [
      new Plugin({
        key: trackChangesPluginKey,
        props: {
          handleTextInput(view, from, to, text) {
            if (!getSuggesting()) return false;
            const { schema } = view.state;
            const insertMark = schema.marks.trackInsert?.create({ author: 'You', timestamp: String(Date.now()) });
            const deleteMark = schema.marks.trackDelete?.create({ author: 'You', timestamp: String(Date.now()) });
            if (!insertMark || !deleteMark) return false;

            const tr = view.state.tr;
            if (from !== to) {
              // Mark replaced text as deletion, then insert suggested text after it.
              tr.addMark(from, to, deleteMark);
              const insertPos = to;
              tr.insertText(text, insertPos);
              tr.addMark(insertPos, insertPos + text.length, insertMark);
            } else {
              tr.insertText(text, from);
              tr.addMark(from, from + text.length, insertMark);
            }
            view.dispatch(tr);
            return true;
          },
          handleKeyDown(view, event) {
            if (!getSuggesting()) return false;
            if (event.key !== 'Backspace' && event.key !== 'Delete') return false;

            const { state } = view;
            const { from, to, empty } = state.selection;
            const deleteMark = state.schema.marks.trackDelete?.create({ author: 'You', timestamp: String(Date.now()) });
            if (!deleteMark) return false;

            if (!empty) {
              event.preventDefault();
              view.dispatch(state.tr.addMark(from, to, deleteMark));
              return true;
            }

            if (event.key === 'Backspace' && from > 1) {
              const charStart = from - 1;
              const $pos = state.doc.resolve(charStart);
              if ($pos.parent.isTextblock && $pos.parentOffset < $pos.parent.content.size) {
                event.preventDefault();
                const tr = state.tr.addMark(charStart, from, deleteMark);
                tr.setSelection(Selection.near(tr.doc.resolve(charStart)));
                view.dispatch(tr);
                return true;
              }
            }

            if (event.key === 'Delete' && to < state.doc.content.size - 1) {
              const charEnd = to + 1;
              const $pos = state.doc.resolve(to);
              if ($pos.parent.isTextblock && $pos.parentOffset < $pos.parent.content.size) {
                event.preventDefault();
                const tr = state.tr.addMark(to, charEnd, deleteMark);
                tr.setSelection(Selection.near(tr.doc.resolve(charEnd)));
                view.dispatch(tr);
                return true;
              }
            }

            return false;
          },
        },
      }),
    ];
  },
});
