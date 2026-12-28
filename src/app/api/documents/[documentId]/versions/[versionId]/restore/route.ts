import { NextRequest, NextResponse } from 'next/server';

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
  if (
    latest &&
    (document.content !== latest.content ||
      document.title !== latest.title ||
      (latest.leftMargin !== null && document.leftMargin !== latest.leftMargin) ||
      (latest.rightMargin !== null && document.rightMargin !== latest.rightMargin))
  ) {
    await createVersion(documentId, {
      message: `Auto-saved before restoring v${target.versionNumber}`,
      title: document.title,
      content: document.content,
      leftMargin: document.leftMargin,
      rightMargin: document.rightMargin,
      isMilestone: true,
    });
  }

  const restoredLeftMargin = target.leftMargin ?? document.leftMargin;
  const restoredRightMargin = target.rightMargin ?? document.rightMargin;

  const updatedDoc = await updateDocument(documentId, {
    title: target.title,
    content: target.content,
    leftMargin: restoredLeftMargin,
    rightMargin: restoredRightMargin,
  });

  const restoredVersion = await createVersion(documentId, {
    message: `Restored from v${target.versionNumber}`,
    title: target.title,
    content: target.content,
    leftMargin: restoredLeftMargin,
    rightMargin: restoredRightMargin,
    isMilestone: true,
  });

  const versions = await listVersions(documentId);

  return NextResponse.json({
    document: updatedDoc,
    version: toVersionSummary(restoredVersion),
    versions,
  });
}
