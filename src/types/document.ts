export type DocumentKind = 'doc' | 'markdown' | 'json' | 'code';

export interface LocalDocument {
  id: string;
  title: string;
  content: string;
  leftMargin: number;
  rightMargin: number;
  kind?: DocumentKind;
  language?: string;
  createdAt: number;
  updatedAt: number;
}

export type DocumentSummary = Pick<LocalDocument, 'id' | 'title' | 'kind' | 'language' | 'createdAt' | 'updatedAt'>;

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
  plainText: string;
  jsonSnapshot: string;
  additions: number;
  deletions: number;
  createdAt: number;
}

export type DocumentVersionSummary = Omit<DocumentVersion, 'content' | 'plainText' | 'jsonSnapshot'>;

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

export type DiffMode = 'text' | 'json' | 'html';

export interface VersionDiffResponse {
  from: DocumentVersionSummary | { id: 'empty'; versionNumber: 0; message: string; title: string; createdAt: number };
  to: DocumentVersionSummary | { id: 'working'; versionNumber: null; message: string; title: string; createdAt: number };
  mode: DiffMode;
  additions: number;
  deletions: number;
  lines: DiffLine[];
}

export interface UncommittedStats {
  latestVersion: DocumentVersionSummary | null;
  versionCount: number;
  hasChanges: boolean;
  additions: number;
  deletions: number;
}
