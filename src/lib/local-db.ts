import { editorMargin, editorRulerMarkersMargin, editorWidth } from '@/config/editor';
import type { DocumentKind, DocumentSummary, DocumentsListResponse, LocalDocument } from '@/types/document';
import type { PageSettings } from '@/types/page-settings';

import { extractDocumentPreview } from './document-preview';
import { generatePublicId, parseDocumentParam } from './document-url';
import { FREE_PLAN_EXPIRY_DAYS, MAX_DOCUMENT_HTML_BYTES } from './plans';
import { createClient } from './supabase/server';
import { createVersion } from './versions-db';

const MAX_MARGIN_SUM = editorWidth - editorRulerMarkersMargin;
const INLINE_DATA_IMAGE_REGEX = /src\s*=\s*["']data:image\//i;

export class DocumentValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'DocumentValidationError';
    this.status = status;
  }
}

function validateDocumentContent(content: string): void {
  if (Buffer.byteLength(content, 'utf8') > MAX_DOCUMENT_HTML_BYTES) {
    throw new DocumentValidationError(
      'Document exceeds the 1 MB size limit. Remove large embedded data or split it into smaller documents.',
      413,
    );
  }
  if (INLINE_DATA_IMAGE_REGEX.test(content)) {
    throw new DocumentValidationError(
      'Inline base64 images are not allowed in documents. Upload images via the image button instead.',
      400,
    );
  }
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42703' || error.code === 'PGRST204' || /does not exist/i.test(error.message ?? '');
}

function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&');
}

function clampMargin(value: number): number {
  return Math.max(0, Math.min(MAX_MARGIN_SUM, Math.round(value)));
}

interface DocumentSummaryRow {
  id: string;
  public_id?: string | null;
  title: string;
  kind: DocumentKind;
  language: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
  folder?: string | null;
  is_starred?: boolean | null;
  deleted_at?: string | null;
}

interface DocumentRow extends DocumentSummaryRow {
  content: string;
  left_margin: number;
  right_margin: number;
  page_settings?: Partial<PageSettings> | null;
}

interface DocumentListRow extends DocumentSummaryRow {
  content?: string | null;
}

const BASE_SUMMARY_COLUMNS = 'id, title, kind, language, created_at, updated_at, expires_at';
const WORKSPACE_SUMMARY_COLUMNS = `${BASE_SUMMARY_COLUMNS}, folder, is_starred, deleted_at`;
const EXT_SUMMARY_COLUMNS = `${WORKSPACE_SUMMARY_COLUMNS}, public_id`;
const BASE_LIST_COLUMNS = `${BASE_SUMMARY_COLUMNS}, content`;
const WORKSPACE_LIST_COLUMNS = `${WORKSPACE_SUMMARY_COLUMNS}, content`;
const EXT_LIST_COLUMNS = `${EXT_SUMMARY_COLUMNS}, content`;
const BASE_FULL_COLUMNS = `${BASE_SUMMARY_COLUMNS}, content, left_margin, right_margin`;
const WORKSPACE_FULL_COLUMNS = `${WORKSPACE_SUMMARY_COLUMNS}, content, left_margin, right_margin, page_settings`;
const EXT_FULL_COLUMNS = `${EXT_SUMMARY_COLUMNS}, content, left_margin, right_margin, page_settings`;

function mapListSummaryRow(row: DocumentListRow): DocumentSummary {
  const summary = mapSummaryRow(row);
  return {
    ...summary,
    preview: extractDocumentPreview(row.content, summary.kind),
  };
}

function mapSummaryRow(row: DocumentSummaryRow): DocumentSummary {
  return {
    id: row.id,
    publicId: row.public_id ?? null,
    title: row.title,
    kind: row.kind ?? 'doc',
    language: row.language ?? undefined,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
    expiresAt: row.expires_at ? Date.parse(row.expires_at) : null,
    folder: row.folder ?? null,
    isStarred: Boolean(row.is_starred),
    deletedAt: row.deleted_at ? Date.parse(row.deleted_at) : null,
  };
}

function mapDocumentRow(row: DocumentRow): LocalDocument {
  return {
    ...mapSummaryRow(row),
    content: row.content,
    leftMargin: row.left_margin,
    rightMargin: row.right_margin,
    pageSettings: row.page_settings ?? null,
  };
}

export async function listDocuments(
  options: { search?: string; offset?: number; limit?: number; view?: 'all' | 'starred' | 'trash'; folder?: string } = {},
): Promise<DocumentsListResponse> {
  const search = options.search?.trim() ?? '';
  const offset = Math.max(0, Math.floor(options.offset ?? 0));
  const limit = Math.max(1, Math.min(100, Math.floor(options.limit ?? 5)));
  const view = options.view ?? 'all';
  const folder = options.folder?.trim() || '';

  const supabase = await createClient();

  for (const cols of [EXT_LIST_COLUMNS, WORKSPACE_LIST_COLUMNS]) {
    let query = supabase
      .from('documents')
      .select(cols, { count: 'exact' })
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (view === 'trash') {
      query = query.not('deleted_at', 'is', null);
    } else {
      query = query.is('deleted_at', null);
      if (view === 'starred') query = query.eq('is_starred', true);
      if (folder) query = query.eq('folder', folder);
    }
    if (search) query = query.ilike('title', `%${escapeLikePattern(search)}%`);

    const result = await query;
    if (!result.error) {
      const items = ((result.data ?? []) as unknown as DocumentListRow[]).map(mapListSummaryRow);
      const total = result.count ?? offset + items.length;
      const nextOffset = offset + items.length;
      const hasMore = nextOffset < total;
      return { items, nextOffset: hasMore ? nextOffset : null, hasMore };
    }
    if (!isMissingColumnError(result.error)) {
      throw new Error(`Failed to list documents: ${result.error.message}`);
    }
  }

  if (view === 'trash' || view === 'starred' || folder) {
    return { items: [], nextOffset: null, hasMore: false };
  }

  let baseQuery = supabase
    .from('documents')
    .select(BASE_LIST_COLUMNS, { count: 'exact' })
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) baseQuery = baseQuery.ilike('title', `%${escapeLikePattern(search)}%`);

  const { data, error, count } = await baseQuery;
  if (error) throw new Error(`Failed to list documents: ${error.message}`);

  const items = ((data ?? []) as DocumentListRow[]).map(mapListSummaryRow);
  const total = count ?? offset + items.length;
  const nextOffset = offset + items.length;
  const hasMore = nextOffset < total;
  return { items, nextOffset: hasMore ? nextOffset : null, hasMore };
}

export async function countMonthlyDocuments(): Promise<number> {
  const supabase = await createClient();
  const cutoffIso = new Date(Date.now() - FREE_PLAN_EXPIRY_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { count, error } = await supabase.from('documents').select('id', { count: 'exact', head: true }).gte('created_at', cutoffIso);
  if (error) return 0;
  return count ?? 0;
}

/**
 * Loads a document by internal UUID, bare `public_id`, or Option B `slug-publicId`.
 */
export async function getDocumentById(idOrSlug: string): Promise<LocalDocument | null> {
  const parsed = parseDocumentParam(idOrSlug);
  if (parsed.kind === 'invalid') return null;

  const supabase = await createClient();
  const filterColumn = parsed.kind === 'uuid' ? 'id' : 'public_id';

  const extResult = await supabase.from('documents').select(EXT_FULL_COLUMNS).eq(filterColumn, parsed.value).maybeSingle();
  if (!extResult.error) {
    return extResult.data ? mapDocumentRow(extResult.data as DocumentRow) : null;
  }
  if (!isMissingColumnError(extResult.error)) {
    throw new Error(`Failed to load document: ${extResult.error.message}`);
  }

  // If `public_id` column hasn't been pushed yet, only UUID lookups can resolve.
  if (parsed.kind === 'publicId') return null;

  const workspaceResult = await supabase.from('documents').select(WORKSPACE_FULL_COLUMNS).eq('id', parsed.value).maybeSingle();
  if (!workspaceResult.error) {
    return workspaceResult.data ? mapDocumentRow(workspaceResult.data as DocumentRow) : null;
  }
  if (!isMissingColumnError(workspaceResult.error)) {
    throw new Error(`Failed to load document: ${workspaceResult.error.message}`);
  }

  const { data, error } = await supabase.from('documents').select(BASE_FULL_COLUMNS).eq('id', parsed.value).maybeSingle();
  if (error) throw new Error(`Failed to load document: ${error.message}`);
  return data ? mapDocumentRow(data as DocumentRow) : null;
}

async function resolveUuid(idOrSlug: string): Promise<string | null> {
  const parsed = parseDocumentParam(idOrSlug);
  if (parsed.kind === 'invalid') return null;
  if (parsed.kind === 'uuid') return parsed.value;
  const doc = await getDocumentById(idOrSlug);
  return doc?.id ?? null;
}

export async function createDocument(
  input: {
    title?: string;
    initialContent?: string;
    kind?: DocumentKind;
    language?: string;
    folder?: string | null;
    pageSettings?: Partial<PageSettings>;
  } = {},
): Promise<LocalDocument> {
  const content = input.initialContent ?? '';
  validateDocumentContent(content);

  const supabase = await createClient();
  const title = input.title?.trim() || 'Untitled Document';

  const basePayload = {
    title,
    content,
    left_margin: editorMargin,
    right_margin: editorMargin,
    kind: input.kind ?? 'doc',
    language: input.language ?? null,
  };

  let created: DocumentRow | null = null;

  const extInsert = await supabase
    .from('documents')
    .insert({
      ...basePayload,
      public_id: generatePublicId(),
      ...(input.folder !== undefined ? { folder: input.folder } : {}),
      ...(input.pageSettings ? { page_settings: input.pageSettings } : {}),
    })
    .select(EXT_FULL_COLUMNS)
    .single();

  if (!extInsert.error && extInsert.data) {
    created = extInsert.data as DocumentRow;
  } else if (extInsert.error?.code === '23505') {
    // Extremely rare public_id collision — retry once with a fresh random ID.
    const retry = await supabase
      .from('documents')
      .insert({
        ...basePayload,
        public_id: generatePublicId(),
        ...(input.folder !== undefined ? { folder: input.folder } : {}),
        ...(input.pageSettings ? { page_settings: input.pageSettings } : {}),
      })
      .select(EXT_FULL_COLUMNS)
      .single();
    if (retry.error || !retry.data) {
      throw new Error(`Failed to create document: ${retry.error?.message ?? 'Unknown error'}`);
    }
    created = retry.data as DocumentRow;
  } else if (isMissingColumnError(extInsert.error)) {
    const wsInsert = await supabase
      .from('documents')
      .insert({
        ...basePayload,
        ...(input.folder !== undefined ? { folder: input.folder } : {}),
        ...(input.pageSettings ? { page_settings: input.pageSettings } : {}),
      })
      .select(WORKSPACE_FULL_COLUMNS)
      .single();
    if (!wsInsert.error && wsInsert.data) {
      created = wsInsert.data as DocumentRow;
    } else if (isMissingColumnError(wsInsert.error)) {
      const baseInsert = await supabase.from('documents').insert(basePayload).select(BASE_FULL_COLUMNS).single();
      if (baseInsert.error || !baseInsert.data) {
        throw new Error(`Failed to create document: ${baseInsert.error?.message ?? 'Unknown error'}`);
      }
      created = baseInsert.data as DocumentRow;
    } else {
      throw new Error(`Failed to create document: ${wsInsert.error?.message ?? 'Unknown error'}`);
    }
  } else {
    throw new Error(`Failed to create document: ${extInsert.error?.message ?? 'Unknown error'}`);
  }

  const mapped = mapDocumentRow(created);

  await createVersion(mapped.id, {
    message: 'Original version',
    title: mapped.title,
    content: mapped.content,
    leftMargin: mapped.leftMargin,
    rightMargin: mapped.rightMargin,
    isMilestone: true,
  });

  return mapped;
}

export interface DocumentPatch {
  title?: string;
  content?: string;
  leftMargin?: number;
  rightMargin?: number;
  kind?: DocumentKind;
  language?: string;
  folder?: string | null;
  isStarred?: boolean;
  pageSettings?: Partial<PageSettings>;
  deletedAt?: string | null;
}

export async function updateDocument(idOrSlug: string, patch: DocumentPatch): Promise<LocalDocument | null> {
  const id = await resolveUuid(idOrSlug);
  if (!id) return null;

  const basePayload: Record<string, unknown> = {};
  const extPayload: Record<string, unknown> = {};

  if (patch.title !== undefined) basePayload.title = patch.title.trim() || 'Untitled Document';
  if (patch.content !== undefined) {
    validateDocumentContent(patch.content);
    basePayload.content = patch.content;
  }
  if (patch.leftMargin !== undefined) basePayload.left_margin = clampMargin(patch.leftMargin);
  if (patch.rightMargin !== undefined) basePayload.right_margin = clampMargin(patch.rightMargin);
  if (patch.kind !== undefined) basePayload.kind = patch.kind;
  if (patch.language !== undefined) basePayload.language = patch.language;

  if (patch.folder !== undefined) extPayload.folder = patch.folder;
  if (patch.isStarred !== undefined) extPayload.is_starred = patch.isStarred;
  if (patch.pageSettings !== undefined) extPayload.page_settings = patch.pageSettings;
  if (patch.deletedAt !== undefined) extPayload.deleted_at = patch.deletedAt;

  const combined = { ...basePayload, ...extPayload };
  if (Object.keys(combined).length === 0) {
    return getDocumentById(id);
  }

  const supabase = await createClient();
  const extResult = await supabase.from('documents').update(combined).eq('id', id).select(EXT_FULL_COLUMNS).maybeSingle();
  if (!extResult.error) {
    return extResult.data ? mapDocumentRow(extResult.data as DocumentRow) : null;
  }
  if (!isMissingColumnError(extResult.error)) {
    throw new Error(`Failed to update document: ${extResult.error.message}`);
  }

  const wsResult = await supabase.from('documents').update(combined).eq('id', id).select(WORKSPACE_FULL_COLUMNS).maybeSingle();
  if (!wsResult.error) {
    return wsResult.data ? mapDocumentRow(wsResult.data as DocumentRow) : null;
  }
  if (!isMissingColumnError(wsResult.error)) {
    throw new Error(`Failed to update document: ${wsResult.error.message}`);
  }

  if (Object.keys(basePayload).length === 0) {
    return getDocumentById(id);
  }
  const { data, error } = await supabase.from('documents').update(basePayload).eq('id', id).select(BASE_FULL_COLUMNS).maybeSingle();
  if (error) throw new Error(`Failed to update document: ${error.message}`);
  return data ? mapDocumentRow(data as DocumentRow) : null;
}

export async function deleteDocument(idOrSlug: string, options: { permanent?: boolean } = {}): Promise<boolean> {
  const id = await resolveUuid(idOrSlug);
  if (!id) return false;

  const supabase = await createClient();

  if (!options.permanent) {
    const soft = await supabase.from('documents').update({ deleted_at: new Date().toISOString() }).eq('id', id).select('id').maybeSingle();

    if (!soft.error) {
      return Boolean(soft.data);
    }
    if (!isMissingColumnError(soft.error)) {
      throw new Error(`Failed to move document to Trash: ${soft.error.message}`);
    }
  }

  const { data, error } = await supabase.from('documents').delete().eq('id', id).select('id').maybeSingle();
  if (error) throw new Error(`Failed to delete document: ${error.message}`);
  return Boolean(data);
}

export async function restoreTrashedDocument(idOrSlug: string): Promise<LocalDocument | null> {
  return updateDocument(idOrSlug, { deletedAt: null });
}
