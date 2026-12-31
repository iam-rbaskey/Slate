import type { PageSettings } from './page-settings';

export type DocumentKind = 'doc' | 'markdown' | 'json' | 'code';

export interface DocumentPreviewBlock {
  type: 'heading' | 'text' | 'list' | 'code' | 'quote' | 'table';
  text: string;
}

export interface LocalDocument {
  id: string;
  /** Short random base62 identifier used in public URLs (`slug-publicId`). */
  publicId?: string | null;
  title: string;
  content: string;
  leftMargin: number;
  rightMargin: number;
  kind?: DocumentKind;
  language?: string;
  createdAt: number;
  updatedAt: number;
  /** Epoch ms when a Free-plan document expires, or null for Paid-plan documents that never expire. */
  expiresAt?: number | null;
  pageSettings?: Partial<PageSettings> | null;
  folder?: string | null;
  isStarred?: boolean;
  deletedAt?: number | null;
}

export type DocumentSummary = Pick<
  LocalDocument,
  'id' | 'publicId' | 'title' | 'kind' | 'language' | 'createdAt' | 'updatedAt' | 'expiresAt' | 'folder' | 'isStarred' | 'deletedAt'
> & {
  /** Compact server-extracted plain-text overview for grid view thumbnails. */
  preview?: DocumentPreviewBlock[];
};

export interface CustomTemplate {
  id: string;
  title: string;
  content: string;
  kind: DocumentKind;
  createdAt: number;
}

export interface DocumentsListResponse {
  items: DocumentSummary[];
  nextOffset: number | null;
  hasMore: boolean;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  parentId: string | null;
  versionNumber: number;
  message: string;
  title: string;
  content: string;
  additions: number;
  deletions: number;
  isSnapshot: boolean;
  isPinned: boolean;
  label?: string | null;
  leftMargin: number | null;
  rightMargin: number | null;
  createdAt: number;
}

export type DocumentVersionSummary = Omit<DocumentVersion, 'content'>;

export interface DiffLine {
  type: 'equal' | 'insert' | 'delete';
  content: string;
  oldLineNumber: number | null;
  newLineNumber: number | null;
}

export interface InlineDiffPart {
  type: 'equal' | 'insert' | 'delete';
  text: string;
}

export type DiffMode = 'text' | 'html';

export interface VersionDiffResponse {
  from: DocumentVersionSummary | { id: 'empty'; versionNumber: 0; message: string; title: string; createdAt: number };
  to: DocumentVersionSummary | { id: 'current'; versionNumber: null; message: string; title: string; createdAt: number };
  mode: DiffMode;
  additions: number;
  deletions: number;
  hasFormattingChanges: boolean;
  lines: DiffLine[];
}
