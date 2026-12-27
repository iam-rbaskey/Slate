import type {
  DiffMode,
  DocumentKind,
  DocumentVersionSummary,
  DocumentsListResponse,
  LocalDocument,
  UncommittedStats,
  VersionDiffResponse,
} from '@/types/document';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error || 'Something went wrong!';
  } catch {
    return 'Something went wrong!';
  }
}

export async function listDocuments(options: { search?: string; offset?: number; limit?: number } = {}): Promise<DocumentsListResponse> {
  const params = new URLSearchParams();
  if (options.search) params.set('search', options.search);
  if (options.offset !== undefined) params.set('offset', String(options.offset));
  if (options.limit !== undefined) params.set('limit', String(options.limit));

  const response = await fetch(`/api/documents?${params.toString()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as DocumentsListResponse;
}

export async function createDocument(input: {
  title?: string;
  initialContent?: string;
  kind?: DocumentKind;
  language?: string;
  jsonSnapshot?: string;
}): Promise<LocalDocument> {
  const response = await fetch('/api/documents', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as LocalDocument;
}

export async function updateDocument(
  id: string,
  patch: { title?: string; content?: string; leftMargin?: number; rightMargin?: number; kind?: DocumentKind; language?: string },
): Promise<LocalDocument> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as LocalDocument;
}

export async function deleteDocument(id: string): Promise<void> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));
}

export async function listVersions(id: string): Promise<{ versions: DocumentVersionSummary[]; uncommitted: UncommittedStats }> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}/versions`, { cache: 'no-store' });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as { versions: DocumentVersionSummary[]; uncommitted: UncommittedStats };
}

export async function commitVersion(
  id: string,
  input: { message?: string; title?: string; content?: string; jsonSnapshot?: string },
): Promise<{ version: DocumentVersionSummary; versions: DocumentVersionSummary[]; uncommitted: UncommittedStats }> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}/versions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as { version: DocumentVersionSummary; versions: DocumentVersionSummary[]; uncommitted: UncommittedStats };
}

export async function getVersionDiff(
  id: string,
  input: { from: string; to: string; mode: DiffMode; workingTitle?: string; workingContent?: string; workingJson?: string },
): Promise<VersionDiffResponse> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}/versions/diff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as VersionDiffResponse;
}

export async function restoreVersion(
  documentId: string,
  versionId: string,
): Promise<{
  document: LocalDocument;
  version: DocumentVersionSummary;
  versions: DocumentVersionSummary[];
  uncommitted: UncommittedStats;
}> {
  const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}/restore`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as {
    document: LocalDocument;
    version: DocumentVersionSummary;
    versions: DocumentVersionSummary[];
    uncommitted: UncommittedStats;
  };
}
