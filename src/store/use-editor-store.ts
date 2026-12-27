import { type Editor } from '@tiptap/react';
import { create } from 'zustand';

interface EditorState {
  editor: Editor | null;
  version: number;
  setEditor: (editor: Editor | null) => void;
  notifyChange: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  editor: null,
  version: 0,
  setEditor: (editor) => set({ editor }),
  notifyChange: () => set((state) => ({ version: state.version + 1 })),
}));
