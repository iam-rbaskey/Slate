import { NextRequest, NextResponse } from 'next/server';

import { htmlToMarkdown } from '@/lib/importers';
import { getDocumentById, updateDocument } from '@/lib/local-db';
import { createVersion, getLatestVersion, getVersion, listVersions, toVersionSummary } from '@/lib/versions-db';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ documentId: string; versionId: string }>;
}

export async function POST(_req: NextRequest, { params }: RouteContext) {
  const { documentId, versionId } = await params;
  const document = await getDocumentById(documentId);

  if (!document) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const target = await getVersion(documentId, versionId);
  if (!target) {
    return NextResponse.json({ error: 'Version not found.' }, { status: 404 });
  }

  const latest = await getLatestVersion(documentId);
  if (latest && (htmlToMarkdown(document.content) !== latest.plainText || document.title !== latest.title)) {
    await createVersion(documentId, {
      message: `Backup before restoring v${target.versionNumber}`,
      title: document.title,
      content: document.content,
    });
  }

  const updatedDoc = await updateDocument(documentId, {
    title: target.title,
    content: target.content,
  });

  const restoredCommit = await createVersion(documentId, {
    message: `Restored from v${target.versionNumber}`,
    title: target.title,
    content: target.content,
    jsonSnapshot: target.jsonSnapshot,
  });

  const versions = await listVersions(documentId);

  return NextResponse.json({
    document: updatedDoc,
    version: toVersionSummary(restoredCommit),
    versions,
    uncommitted: {
      latestVersion: toVersionSummary(restoredCommit),
      versionCount: versions.length,
      hasChanges: false,
      additions: 0,
      deletions: 0,
    },
  });
}
