import type {
  CustomTemplate,
  DiffMode,
  DocumentKind,
  DocumentVersion,
  DocumentVersionSummary,
  DocumentsListResponse,
  LocalDocument,
  VersionDiffResponse,
} from '@/types/document';
import type { PageSettings } from '@/types/page-settings';

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error || 'Something went wrong!';
  } catch {
    return 'Something went wrong!';
  }
}

export async function listDocuments(
  options: { search?: string; offset?: number; limit?: number; view?: 'all' | 'starred' | 'trash'; folder?: string } = {},
): Promise<DocumentsListResponse> {
  const params = new URLSearchParams();
  if (options.search) params.set('search', options.search);
  if (options.offset !== undefined) params.set('offset', String(options.offset));
  if (options.limit !== undefined) params.set('limit', String(options.limit));
  if (options.view) params.set('view', options.view);
  if (options.folder) params.set('folder', options.folder);

  const response = await fetch(`/api/documents?${params.toString()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as DocumentsListResponse;
}

export async function createDocument(input: {
  title?: string;
  initialContent?: string;
  kind?: DocumentKind;
  language?: string;
  folder?: string | null;
  pageSettings?: Partial<PageSettings>;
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
  patch: {
    title?: string;
    content?: string;
    leftMargin?: number;
    rightMargin?: number;
    kind?: DocumentKind;
    language?: string;
    folder?: string | null;
    isStarred?: boolean;
    pageSettings?: Partial<PageSettings>;
  },
): Promise<LocalDocument> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as LocalDocument;
}

export async function deleteDocument(id: string, permanent = false): Promise<void> {
  const query = permanent ? '?permanent=true' : '';
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}${query}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));
}

export async function restoreTrashedDocument(id: string): Promise<LocalDocument> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}/restore`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));
  return (await response.json()) as LocalDocument;
}

export async function listVersions(id: string): Promise<{ versions: DocumentVersionSummary[] }> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}/versions`, { cache: 'no-store' });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as { versions: DocumentVersionSummary[] };
}

export async function getVersionFull(documentId: string, versionId: string): Promise<DocumentVersion> {
  const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}`, {
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));
  const data = (await response.json()) as { version: DocumentVersion };
  return data.version;
}

export async function updateVersionMeta(
  documentId: string,
  versionId: string,
  patch: { isPinned?: boolean; label?: string | null },
): Promise<{ version: DocumentVersionSummary; versions: DocumentVersionSummary[] }> {
  const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));
  return (await response.json()) as { version: DocumentVersionSummary; versions: DocumentVersionSummary[] };
}

export async function saveVersion(
  id: string,
  input: { message?: string; title?: string; content?: string; leftMargin?: number; rightMargin?: number; force?: boolean },
): Promise<{ version: DocumentVersionSummary; versions: DocumentVersionSummary[] }> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}/versions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as { version: DocumentVersionSummary; versions: DocumentVersionSummary[] };
}

export async function getVersionDiff(
  id: string,
  input: { from: string; to: string; mode: DiffMode; currentTitle?: string; currentContent?: string },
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
}> {
  const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionId)}/restore`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));

  return (await response.json()) as {
    document: LocalDocument;
    version: DocumentVersionSummary;
    versions: DocumentVersionSummary[];
  };
}

export async function listCustomTemplates(): Promise<CustomTemplate[]> {
  const response = await fetch('/api/templates', { cache: 'no-store' });
  if (!response.ok) return [];
  const data = (await response.json()) as { templates?: CustomTemplate[] };
  return data.templates ?? [];
}

export async function createCustomTemplate(input: { title: string; content: string; kind?: DocumentKind }): Promise<CustomTemplate> {
  const response = await fetch('/api/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await parseErrorMessage(response));
  return (await response.json()) as CustomTemplate;
}

export async function deleteCustomTemplate(id: string): Promise<void> {
  const response = await fetch(`/api/templates/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!response.ok) throw new Error(await parseErrorMessage(response));
}
