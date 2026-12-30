import { type Editor } from '@tiptap/react';
import { create } from 'zustand';

interface EditorState {
  editor: Editor | null;
  version: number;
  totalPages: number;
  currentPage: number;
  setEditor: (editor: Editor | null) => void;
  notifyChange: () => void;
  setPaginationState: (totalPages: number, currentPage: number) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  editor: null,
  version: 0,
  totalPages: 1,
  currentPage: 1,
  setEditor: (editor) => set({ editor }),
  notifyChange: () => set((state) => ({ version: state.version + 1 })),
  setPaginationState: (totalPages, currentPage) =>
    set((state) => (state.totalPages === totalPages && state.currentPage === currentPage ? state : { totalPages, currentPage })),
}));
