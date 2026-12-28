import type { DocumentVersion, DocumentVersionSummary, LocalDocument } from '@/types/document';

import { describeDocumentChange } from './change-summary';
import { computeLineDiff } from './diff';
import { htmlToMarkdown } from './importers';
import { MAX_VERSIONS_PER_DOCUMENT, VERSION_COALESCE_WINDOW_MS, VERSION_SNAPSHOT_INTERVAL } from './plans';
import { createClient } from './supabase/server';
import { applyTextPatch, createTextPatch } from './version-patch';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ANCESTOR_FETCH_BATCH = VERSION_SNAPSHOT_INTERVAL + 5;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

const MILESTONE_PREFIXES = [
  'Original version',
  'Renamed',
  'Restored',
  'Auto-saved before restoring',
  'Changed page margins',
  'Updated images',
];

function isMilestoneMessage(message: string): boolean {
  return MILESTONE_PREFIXES.some((prefix) => message.startsWith(prefix));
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
  is_snapshot: boolean;
  is_pinned: boolean;
  label?: string | null;
  left_margin: number | null;
  right_margin: number | null;
  created_at: string;
}

interface VersionStorageRow extends VersionSummaryRow {
  content: string;
  patch: string | null;
}

const SUMMARY_COLUMNS =
  'id, document_id, parent_id, version_number, message, title, additions, deletions, is_snapshot, is_pinned, left_margin, right_margin, created_at';
const STORAGE_COLUMNS = `${SUMMARY_COLUMNS}, content, patch`;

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
    isSnapshot: row.is_snapshot,
    isPinned: row.is_pinned,
    label: row.label ?? null,
    leftMargin: row.left_margin,
    rightMargin: row.right_margin,
    createdAt: Date.parse(row.created_at),
  };
}

function mapVersionRow(row: VersionSummaryRow, content: string): DocumentVersion {
  return {
    ...mapSummaryRow(row),
    content,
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
    isSnapshot: version.isSnapshot,
    isPinned: version.isPinned,
    label: version.label ?? null,
    leftMargin: version.leftMargin,
    rightMargin: version.rightMargin,
    createdAt: version.createdAt,
  };
}

/**
 * Reconstructs the full HTML content of a version row by walking back to the nearest snapshot
 * and applying stored delta patches forward.
 */
async function reconstructContent(
  supabase: Awaited<ReturnType<typeof createClient>>,
  documentId: string,
  target: VersionStorageRow,
): Promise<string> {
  if (target.is_snapshot || !target.patch) {
    return target.content;
  }

  const byId = new Map<string, VersionStorageRow>([[target.id, target]]);
  let cursor: VersionStorageRow = target;
  const chain: VersionStorageRow[] = [target];
  let fetchedBefore = target.version_number;

  while (!cursor.is_snapshot) {
    if (!cursor.parent_id) {
      throw new Error(`Version v${cursor.version_number} is missing its parent snapshot.`);
    }

    let parent = byId.get(cursor.parent_id);
    if (!parent) {
      // Batch-fetch the preceding versions so normal <=10-hop chains require only 1 round-trip.
      const { data, error } = await supabase
        .from('document_versions')
        .select(STORAGE_COLUMNS)
        .eq('document_id', documentId)
        .lt('version_number', fetchedBefore)
        .order('version_number', { ascending: false })
        .limit(ANCESTOR_FETCH_BATCH);

      if (error) {
        throw new Error(`Failed to load version ancestors: ${error.message}`);
      }

      const batch = (data ?? []) as VersionStorageRow[];
      if (batch.length === 0) {
        throw new Error(`Could not locate snapshot ancestor for version v${target.version_number}.`);
      }

      for (const row of batch) {
        byId.set(row.id, row);
      }
      fetchedBefore = batch[batch.length - 1].version_number;
      parent = byId.get(cursor.parent_id);

      if (!parent) {
        // Parent may sit outside the window (e.g. restored/branched history); fetch directly by ID.
        const { data: directParent, error: directError } = await supabase
          .from('document_versions')
          .select(STORAGE_COLUMNS)
          .eq('document_id', documentId)
          .eq('id', cursor.parent_id)
          .maybeSingle();

        if (directError || !directParent) {
          throw new Error(`Could not load parent version for v${cursor.version_number}.`);
        }

        parent = directParent as VersionStorageRow;
        byId.set(parent.id, parent);
        fetchedBefore = Math.min(fetchedBefore, parent.version_number);
      }
    }

    chain.push(parent);
    cursor = parent;
  }

  let html = cursor.content;
  for (let i = chain.length - 2; i >= 0; i--) {
    const step = chain[i];
    if (step.is_snapshot || !step.patch) {
      html = step.content;
    } else {
      html = applyTextPatch(html, step.patch);
    }
  }

  return html;
}

/**
 * Counts how many consecutive delta rows lead to `parent` (including `parent` itself).
 * Returns 0 if `parent` is a full snapshot or null.
 */
async function countDeltasSinceSnapshot(
  supabase: Awaited<ReturnType<typeof createClient>>,
  documentId: string,
  parent: VersionStorageRow | null,
): Promise<number> {
  if (!parent || parent.is_snapshot) return 0;

  const { data, error } = await supabase
    .from('document_versions')
    .select('id, parent_id, is_snapshot, version_number')
    .eq('document_id', documentId)
    .lte('version_number', parent.version_number)
    .order('version_number', { ascending: false })
    .limit(VERSION_SNAPSHOT_INTERVAL + 2);

  if (error || !data) return VERSION_SNAPSHOT_INTERVAL;

  const byId = new Map(data.map((row) => [row.id, row]));
  let count = 0;
  let current: { id: string; parent_id: string | null; is_snapshot: boolean } | undefined = byId.get(parent.id);

  while (current && !current.is_snapshot && count < VERSION_SNAPSHOT_INTERVAL) {
    count++;
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }

  return count;
}

function chooseVersionPayload(
  baseContent: string | null,
  nextContent: string,
  forceSnapshot: boolean,
): { isSnapshot: boolean; content: string; patch: string | null } {
  if (forceSnapshot || baseContent === null) {
    return { isSnapshot: true, content: nextContent, patch: null };
  }

  const patch = createTextPatch(baseContent, nextContent);
  // Only store a delta when it is strictly smaller than the full HTML content.
  if (Buffer.byteLength(patch, 'utf8') < Buffer.byteLength(nextContent, 'utf8')) {
    return { isSnapshot: false, content: '', patch };
  }

  return { isSnapshot: true, content: nextContent, patch: null };
}

export async function listVersions(documentId: string): Promise<DocumentVersionSummary[]> {
  if (!isUuid(documentId)) return [];

  const supabase = await createClient();
  const withLabel = await supabase
    .from('document_versions')
    .select(`${SUMMARY_COLUMNS}, label`)
    .eq('document_id', documentId)
    .order('version_number', { ascending: false });

  if (!withLabel.error) {
    return ((withLabel.data ?? []) as VersionSummaryRow[]).map(mapSummaryRow);
  }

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

export async function setVersionMeta(
  documentId: string,
  versionId: string,
  patch: { isPinned?: boolean; label?: string | null },
): Promise<DocumentVersion | null> {
  if (!isUuid(documentId) || !isUuid(versionId)) return null;

  const supabase = await createClient();
  const fullPayload: Record<string, unknown> = {};
  if (patch.isPinned !== undefined) fullPayload.is_pinned = patch.isPinned;
  if (patch.label !== undefined) fullPayload.label = patch.label?.trim() || null;

  if (Object.keys(fullPayload).length === 0) return getVersion(documentId, versionId);

  const attempt = await supabase
    .from('document_versions')
    .update(fullPayload)
    .eq('document_id', documentId)
    .eq('id', versionId)
    .select('id')
    .maybeSingle();

  if (attempt.error && patch.isPinned !== undefined) {
    // Fallback before label column is pushed: still persist is_pinned.
    const fallback = await supabase
      .from('document_versions')
      .update({ is_pinned: patch.isPinned })
      .eq('document_id', documentId)
      .eq('id', versionId)
      .select('id')
      .maybeSingle();
    if (fallback.error || !fallback.data) return null;
  } else if (attempt.error) {
    throw new Error(`Failed to update version metadata: ${attempt.error.message}`);
  } else if (!attempt.data) {
    return null;
  }

  return getVersion(documentId, versionId);
}

export async function getVersion(documentId: string, versionId: string): Promise<DocumentVersion | null> {
  if (!isUuid(documentId) || !isUuid(versionId)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('document_versions')
    .select(STORAGE_COLUMNS)
    .eq('document_id', documentId)
    .eq('id', versionId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load version: ${error.message}`);
  }
  if (!data) return null;

  const row = data as VersionStorageRow;
  const content = await reconstructContent(supabase, documentId, row);
  return mapVersionRow(row, content);
}

export async function getLatestVersion(documentId: string): Promise<DocumentVersion | null> {
  if (!isUuid(documentId)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('document_versions')
    .select(STORAGE_COLUMNS)
    .eq('document_id', documentId)
    .order('version_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load latest version: ${error.message}`);
  }
  if (!data) return null;

  const row = data as VersionStorageRow;
  const content = await reconstructContent(supabase, documentId, row);
  return mapVersionRow(row, content);
}

/**
 * Keeps version history capped at MAX_VERSIONS_PER_DOCUMENT while preserving v1 (Original version)
 * and any pinned versions. Before deleting a row that surviving delta rows depend on, promotes
 * those dependent rows to full snapshots so history stays 100% readable.
 */
async function pruneExcessVersions(documentId: string): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('document_versions')
    .select(STORAGE_COLUMNS)
    .eq('document_id', documentId)
    .order('version_number', { ascending: true });

  if (error || !data || data.length <= MAX_VERSIONS_PER_DOCUMENT) return;

  const rows = data as VersionStorageRow[];
  const excessCount = rows.length - MAX_VERSIONS_PER_DOCUMENT;
  const candidates = rows.filter((row) => row.version_number > 1 && !row.is_pinned).slice(0, excessCount);
  if (candidates.length === 0) return;

  const deleteSet = new Set(candidates.map((row) => row.id));

  // Promote any surviving delta row whose parent is about to be deleted.
  const dependentsToPromote = rows.filter(
    (row) => !deleteSet.has(row.id) && !row.is_snapshot && row.parent_id !== null && deleteSet.has(row.parent_id),
  );

  for (const dependent of dependentsToPromote) {
    const fullContent = await reconstructContent(supabase, documentId, dependent);
    const { error: promoteError } = await supabase
      .from('document_versions')
      .update({
        is_snapshot: true,
        content: fullContent,
        patch: null,
      })
      .eq('id', dependent.id);

    if (promoteError) {
      // Abort pruning rather than leaving an unreadable delta row.
      return;
    }
  }

  await supabase
    .from('document_versions')
    .delete()
    .in('id', [...deleteSet]);
}

export interface CreateVersionInput {
  message?: string;
  title: string;
  content: string;
  leftMargin?: number | null;
  rightMargin?: number | null;
  skipIfUnchanged?: boolean;
  /** Milestones always create a distinct full snapshot instead of coalescing. */
  isMilestone?: boolean;
}

export async function createVersion(documentId: string, input: CreateVersionInput): Promise<DocumentVersion> {
  if (!isUuid(documentId)) {
    throw new Error('Invalid document ID.');
  }

  const supabase = await createClient();
  const { data: latestRaw, error: latestError } = await supabase
    .from('document_versions')
    .select(STORAGE_COLUMNS)
    .eq('document_id', documentId)
    .order('version_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestError) {
    throw new Error(`Failed to load latest version: ${latestError.message}`);
  }

  const parentRow = (latestRaw as VersionStorageRow | null) ?? null;
  const parentContent = parentRow ? await reconstructContent(supabase, documentId, parentRow) : null;
  const parent = parentRow && parentContent !== null ? mapVersionRow(parentRow, parentContent) : null;

  if (input.skipIfUnchanged && parent && parent.title === input.title && parent.content === input.content) {
    return parent;
  }

  const nextPlainText = htmlToMarkdown(input.content);
  const leftMargin = input.leftMargin !== undefined ? input.leftMargin : (parent?.leftMargin ?? null);
  const rightMargin = input.rightMargin !== undefined ? input.rightMargin : (parent?.rightMargin ?? null);

  // Coalesce consecutive auto-saved edits within a 5-minute window to keep storage compact.
  const canCoalesce =
    !input.isMilestone &&
    !input.message &&
    parent !== null &&
    parentRow !== null &&
    parent.versionNumber > 1 &&
    parent.parentId !== null &&
    !isMilestoneMessage(parent.message) &&
    Date.now() - parent.createdAt < VERSION_COALESCE_WINDOW_MS;

  if (canCoalesce && parent && parentRow) {
    const baseVersion = parent.parentId ? await getVersion(documentId, parent.parentId) : null;
    const basePlainText = baseVersion ? htmlToMarkdown(baseVersion.content) : '';
    const textDiff = computeLineDiff(basePlainText, nextPlainText);
    const styleOnlyChange =
      baseVersion !== null && baseVersion.content !== input.content && textDiff.additions === 0 && textDiff.deletions === 0;
    const stats = styleOnlyChange ? computeLineDiff(baseVersion.content, input.content) : textDiff;

    const updatedMessage = describeDocumentChange({
      prevTitle: baseVersion?.title ?? null,
      nextTitle: input.title,
      prevContent: baseVersion?.content ?? null,
      nextContent: input.content,
      prevPlainText: baseVersion ? basePlainText : null,
      nextPlainText,
      additions: textDiff.additions,
      deletions: textDiff.deletions,
    });

    const storage = chooseVersionPayload(baseVersion?.content ?? null, input.content, parentRow.is_snapshot);

    const { data, error } = await supabase
      .from('document_versions')
      .update({
        message: updatedMessage,
        title: input.title,
        content: storage.content,
        patch: storage.patch,
        is_snapshot: storage.isSnapshot,
        additions: stats.additions,
        deletions: stats.deletions,
        left_margin: leftMargin,
        right_margin: rightMargin,
        created_at: new Date().toISOString(),
      })
      .eq('id', parent.id)
      .select(SUMMARY_COLUMNS)
      .single();

    if (!error && data) {
      return mapVersionRow(data as VersionSummaryRow, input.content);
    }
  }

  const prevPlainText = parent ? htmlToMarkdown(parent.content) : '';
  const textDiff = computeLineDiff(prevPlainText, nextPlainText);
  const styleOnlyChange = parent !== null && parent.content !== input.content && textDiff.additions === 0 && textDiff.deletions === 0;
  const stats = styleOnlyChange ? computeLineDiff(parent.content, input.content) : textDiff;

  const nextNumber = (parent?.versionNumber ?? 0) + 1;
  const autoMessage = describeDocumentChange({
    prevTitle: parent?.title ?? null,
    nextTitle: input.title,
    prevContent: parent?.content ?? null,
    nextContent: input.content,
    prevPlainText: parent ? prevPlainText : null,
    nextPlainText,
    additions: textDiff.additions,
    deletions: textDiff.deletions,
  });

  const deltaCount = await countDeltasSinceSnapshot(supabase, documentId, parentRow);
  const forceSnapshot = nextNumber === 1 || Boolean(input.isMilestone) || deltaCount >= VERSION_SNAPSHOT_INTERVAL - 1;
  const storage = chooseVersionPayload(parent?.content ?? null, input.content, forceSnapshot);

  const { data, error } = await supabase
    .from('document_versions')
    .insert({
      document_id: documentId,
      parent_id: parent?.id ?? null,
      version_number: nextNumber,
      message: input.message?.trim() || autoMessage,
      title: input.title,
      content: storage.content,
      patch: storage.patch,
      is_snapshot: storage.isSnapshot,
      additions: stats.additions,
      deletions: stats.deletions,
      left_margin: leftMargin,
      right_margin: rightMargin,
    })
    .select(SUMMARY_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(`Failed to create version: ${error?.message ?? 'Unknown error'}`);
  }

  await pruneExcessVersions(documentId);

  return mapVersionRow(data as VersionSummaryRow, input.content);
}

export async function ensureInitialVersion(doc: LocalDocument): Promise<DocumentVersion> {
  const latest = await getLatestVersion(doc.id);
  if (latest) return latest;

  return createVersion(doc.id, {
    message: 'Original version',
    title: doc.title,
    content: doc.content,
    leftMargin: doc.leftMargin,
    rightMargin: doc.rightMargin,
    isMilestone: true,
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
