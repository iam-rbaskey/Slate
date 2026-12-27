import { NextRequest, NextResponse } from 'next/server';

import { computeLineDiff } from '@/lib/diff';
import { htmlToMarkdown } from '@/lib/importers';
import { getDocumentById, updateDocument } from '@/lib/local-db';
import { createVersion, ensureInitialVersion, listVersions, toVersionSummary } from '@/lib/versions-db';
import type { UncommittedStats } from '@/types/document';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const document = await getDocumentById(documentId);

  if (!document) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const latest = await ensureInitialVersion(document);
  const versions = await listVersions(documentId);

  const workingPlain = htmlToMarkdown(document.content);
  const diff = computeLineDiff(latest.plainText, workingPlain);
  const hasChanges = diff.additions > 0 || diff.deletions > 0 || document.title !== latest.title;

  const uncommitted: UncommittedStats = {
    latestVersion: toVersionSummary(latest),
    versionCount: versions.length,
    hasChanges,
    additions: diff.additions,
    deletions: diff.deletions,
  };

  return NextResponse.json({ versions, uncommitted });
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const document = await getDocumentById(documentId);

  if (!document) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  let body: { message?: unknown; title?: unknown; content?: unknown; jsonSnapshot?: unknown } = {};
  try {
    body = (await req.json()) as { message?: unknown; title?: unknown; content?: unknown; jsonSnapshot?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const title = typeof body.title === 'string' ? body.title : document.title;
  const content = typeof body.content === 'string' ? body.content : document.content;
  const message = typeof body.message === 'string' ? body.message : undefined;
  const jsonSnapshot = typeof body.jsonSnapshot === 'string' ? body.jsonSnapshot : undefined;

  if (title !== document.title || content !== document.content) {
    await updateDocument(documentId, { title, content });
  }

  await ensureInitialVersion(document);
  const version = await createVersion(documentId, { message, title, content, jsonSnapshot });
  const versions = await listVersions(documentId);

  const uncommitted: UncommittedStats = {
    latestVersion: toVersionSummary(version),
    versionCount: versions.length,
    hasChanges: false,
    additions: 0,
    deletions: 0,
  };

  return NextResponse.json({ version: toVersionSummary(version), versions, uncommitted }, { status: 201 });
}
