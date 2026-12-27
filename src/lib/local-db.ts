import { editorMargin, editorRulerMarkersMargin, editorWidth } from '@/config/editor';
import type { DocumentKind, DocumentSummary, DocumentsListResponse, LocalDocument } from '@/types/document';

import { createClient } from './supabase/server';
import { createVersion } from './versions-db';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MARGIN_SUM = editorWidth - editorRulerMarkersMargin;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function escapeLikePattern(term: string): string {
  return term.replace(/[\\%_]/g, '\\$&');
}

function clampMargin(value: number): number {
  return Math.max(0, Math.min(MAX_MARGIN_SUM, Math.round(value)));
}

interface DocumentSummaryRow {
  id: string;
  title: string;
  kind: DocumentKind;
  language: string | null;
  created_at: string;
  updated_at: string;
}

interface DocumentRow extends DocumentSummaryRow {
  content: string;
  left_margin: number;
  right_margin: number;
}

const SUMMARY_COLUMNS = 'id, title, kind, language, created_at, updated_at';
const FULL_COLUMNS = `${SUMMARY_COLUMNS}, content, left_margin, right_margin`;

function mapSummaryRow(row: DocumentSummaryRow): DocumentSummary {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind ?? 'doc',
    language: row.language ?? undefined,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
  };
}

function mapDocumentRow(row: DocumentRow): LocalDocument {
  return {
    ...mapSummaryRow(row),
    content: row.content,
    leftMargin: row.left_margin,
    rightMargin: row.right_margin,
  };
}

export async function listDocuments(options: { search?: string; offset?: number; limit?: number } = {}): Promise<DocumentsListResponse> {
  const search = options.search?.trim() ?? '';
  const offset = Math.max(0, Math.floor(options.offset ?? 0));
  const limit = Math.max(1, Math.min(100, Math.floor(options.limit ?? 5)));

  const supabase = await createClient();
  let query = supabase
    .from('documents')
    .select(SUMMARY_COLUMNS, { count: 'exact' })
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
    query = query.ilike('title', `%${escapeLikePattern(search)}%`);
  }

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Failed to list documents: ${error.message}`);
  }

  const items = ((data ?? []) as DocumentSummaryRow[]).map(mapSummaryRow);
  const total = count ?? offset + items.length;
  const nextOffset = offset + items.length;
  const hasMore = nextOffset < total;

  return {
    items,
    nextOffset: hasMore ? nextOffset : null,
    hasMore,
  };
}

export async function getDocumentById(id: string): Promise<LocalDocument | null> {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.from('documents').select(FULL_COLUMNS).eq('id', id).maybeSingle();

  if (error) {
    throw new Error(`Failed to load document: ${error.message}`);
  }

  return data ? mapDocumentRow(data as DocumentRow) : null;
}

export async function createDocument(
  input: { title?: string; initialContent?: string; kind?: DocumentKind; language?: string; jsonSnapshot?: string } = {},
): Promise<LocalDocument> {
  const supabase = await createClient();
  const title = input.title?.trim() || 'Untitled Document';

  const { data, error } = await supabase
    .from('documents')
    .insert({
      title,
      content: input.initialContent ?? '',
      left_margin: editorMargin,
      right_margin: editorMargin,
      kind: input.kind ?? 'doc',
      language: input.language ?? null,
    })
    .select(FULL_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Failed to create document: ${error?.message ?? 'Unknown error'}`);
  }

  const created = mapDocumentRow(data as DocumentRow);

  await createVersion(created.id, {
    message: 'Initial version',
    title: created.title,
    content: created.content,
    jsonSnapshot: input.jsonSnapshot ?? '',
  });

  return created;
}

export interface DocumentPatch {
  title?: string;
  content?: string;
  leftMargin?: number;
  rightMargin?: number;
  kind?: DocumentKind;
  language?: string;
}

export async function updateDocument(id: string, patch: DocumentPatch): Promise<LocalDocument | null> {
  if (!isUuid(id)) return null;

  const updatePayload: Record<string, unknown> = {};

  if (patch.title !== undefined) updatePayload.title = patch.title.trim() || 'Untitled Document';
  if (patch.content !== undefined) updatePayload.content = patch.content;
  if (patch.leftMargin !== undefined) updatePayload.left_margin = clampMargin(patch.leftMargin);
  if (patch.rightMargin !== undefined) updatePayload.right_margin = clampMargin(patch.rightMargin);
  if (patch.kind !== undefined) updatePayload.kind = patch.kind;
  if (patch.language !== undefined) updatePayload.language = patch.language;

  if (Object.keys(updatePayload).length === 0) {
    return getDocumentById(id);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from('documents').update(updatePayload).eq('id', id).select(FULL_COLUMNS).maybeSingle();

  if (error) {
    throw new Error(`Failed to update document: ${error.message}`);
  }

  return data ? mapDocumentRow(data as DocumentRow) : null;
}

export async function deleteDocument(id: string): Promise<boolean> {
  if (!isUuid(id)) return false;

  const supabase = await createClient();
  // ON DELETE CASCADE in Postgres automatically removes document_versions rows.
  const { data, error } = await supabase.from('documents').delete().eq('id', id).select('id').maybeSingle();

  if (error) {
    throw new Error(`Failed to delete document: ${error.message}`);
  }

  return Boolean(data);
}
