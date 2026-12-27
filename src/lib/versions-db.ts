import type { DocumentVersion, DocumentVersionSummary, LocalDocument } from '@/types/document';

import { describeDocumentChange } from './change-summary';
import { computeLineDiff } from './diff';
import { htmlToMarkdown } from './importers';
import { createClient } from './supabase/server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

interface VersionSummaryRow {
  id: string;
  document_id: string;
  parent_id: string | null;
  version_number: number;
  message: string;
  title: string;
  additions: number;
  deletions: number;
  created_at: string;
}

interface VersionRow extends VersionSummaryRow {
  content: string;
  plain_text: string;
  json_snapshot: string;
}

const SUMMARY_COLUMNS = 'id, document_id, parent_id, version_number, message, title, additions, deletions, created_at';
const FULL_COLUMNS = `${SUMMARY_COLUMNS}, content, plain_text, json_snapshot`;

function mapSummaryRow(row: VersionSummaryRow): DocumentVersionSummary {
  return {
    id: row.id,
    documentId: row.document_id,
    parentId: row.parent_id,
    versionNumber: row.version_number,
    message: row.message,
    title: row.title,
    additions: row.additions,
    deletions: row.deletions,
    createdAt: Date.parse(row.created_at),
  };
}

function mapVersionRow(row: VersionRow): DocumentVersion {
  return {
    ...mapSummaryRow(row),
    content: row.content,
    plainText: row.plain_text,
    jsonSnapshot: row.json_snapshot,
  };
}

export function toVersionSummary(version: DocumentVersion): DocumentVersionSummary {
  return {
    id: version.id,
    documentId: version.documentId,
    parentId: version.parentId,
    versionNumber: version.versionNumber,
    message: version.message,
    title: version.title,
    additions: version.additions,
    deletions: version.deletions,
    createdAt: version.createdAt,
  };
}

export async function listVersions(documentId: string): Promise<DocumentVersionSummary[]> {
  if (!isUuid(documentId)) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('document_versions')
    .select(SUMMARY_COLUMNS)
    .eq('document_id', documentId)
    .order('version_number', { ascending: false });

  if (error) {
    throw new Error(`Failed to list versions: ${error.message}`);
  }

  return ((data ?? []) as VersionSummaryRow[]).map(mapSummaryRow);
}

export async function getVersion(documentId: string, versionId: string): Promise<DocumentVersion | null> {
  if (!isUuid(documentId) || !isUuid(versionId)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('document_versions')
    .select(FULL_COLUMNS)
    .eq('document_id', documentId)
    .eq('id', versionId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load version: ${error.message}`);
  }

  return data ? mapVersionRow(data as VersionRow) : null;
}

export async function getLatestVersion(documentId: string): Promise<DocumentVersion | null> {
  if (!isUuid(documentId)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('document_versions')
    .select(FULL_COLUMNS)
    .eq('document_id', documentId)
    .order('version_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load latest version: ${error.message}`);
  }

  return data ? mapVersionRow(data as VersionRow) : null;
}

export interface CreateVersionInput {
  message?: string;
  title: string;
  content: string;
  jsonSnapshot?: string;
  /** When true, skips creating a duplicate version if title and HTML content match the latest version. */
  skipIfUnchanged?: boolean;
}

export async function createVersion(documentId: string, input: CreateVersionInput): Promise<DocumentVersion> {
  if (!isUuid(documentId)) {
    throw new Error('Invalid document ID.');
  }

  const supabase = await createClient();
  const parent = await getLatestVersion(documentId);

  if (input.skipIfUnchanged && parent && parent.title === input.title && parent.content === input.content) {
    return parent;
  }

  const plainText = htmlToMarkdown(input.content);
  const textDiff = computeLineDiff(parent?.plainText ?? '', plainText);

  // If only formatting/styles changed (plain text identical), count changed markup lines so history reflects the change.
  const styleOnlyChange = parent !== null && parent.content !== input.content && textDiff.additions === 0 && textDiff.deletions === 0;
  const stats = styleOnlyChange ? computeLineDiff(parent.content, input.content) : textDiff;

  const nextNumber = (parent?.versionNumber ?? 0) + 1;
  const autoMessage = describeDocumentChange({
    prevTitle: parent?.title ?? null,
    nextTitle: input.title,
    prevContent: parent?.content ?? null,
    nextContent: input.content,
    prevPlainText: parent?.plainText ?? null,
    nextPlainText: plainText,
    additions: textDiff.additions,
    deletions: textDiff.deletions,
  });

  const { data, error } = await supabase
    .from('document_versions')
    .insert({
      document_id: documentId,
      parent_id: parent?.id ?? null,
      version_number: nextNumber,
      message: input.message?.trim() || autoMessage,
      title: input.title,
      content: input.content,
      plain_text: plainText,
      json_snapshot: input.jsonSnapshot ?? '',
      additions: stats.additions,
      deletions: stats.deletions,
    })
    .select(FULL_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Failed to create version: ${error?.message ?? 'Unknown error'}`);
  }

  return mapVersionRow(data as VersionRow);
}

export async function ensureInitialVersion(doc: LocalDocument): Promise<DocumentVersion> {
  const latest = await getLatestVersion(doc.id);
  if (latest) return latest;

  return createVersion(doc.id, {
    message: 'Original version',
    title: doc.title,
    content: doc.content,
    jsonSnapshot: '',
  });
}

export async function deleteAllVersions(documentId: string): Promise<void> {
  if (!isUuid(documentId)) return;

  const supabase = await createClient();
  const { error } = await supabase.from('document_versions').delete().eq('document_id', documentId);

  if (error) {
    throw new Error(`Failed to delete versions: ${error.message}`);
  }
}
