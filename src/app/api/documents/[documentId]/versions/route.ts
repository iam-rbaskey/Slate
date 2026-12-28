import { NextRequest, NextResponse } from 'next/server';

import { getDocumentById, updateDocument } from '@/lib/local-db';
import { createVersion, ensureInitialVersion, listVersions, toVersionSummary } from '@/lib/versions-db';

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

  await ensureInitialVersion(document);
  const versions = await listVersions(documentId);

  return NextResponse.json({ versions });
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const document = await getDocumentById(documentId);

  if (!document) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  let body: { message?: unknown; title?: unknown; content?: unknown; leftMargin?: unknown; rightMargin?: unknown; force?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const title = typeof body.title === 'string' ? body.title : document.title;
  const content = typeof body.content === 'string' ? body.content : document.content;
  const leftMargin = typeof body.leftMargin === 'number' && Number.isFinite(body.leftMargin) ? body.leftMargin : document.leftMargin;
  const rightMargin = typeof body.rightMargin === 'number' && Number.isFinite(body.rightMargin) ? body.rightMargin : document.rightMargin;
  const message = typeof body.message === 'string' ? body.message : undefined;
  const force = body.force === true;

  if (title !== document.title || content !== document.content) {
    await updateDocument(documentId, { title, content });
  }

  await ensureInitialVersion(document);
  const version = await createVersion(documentId, {
    message,
    title,
    content,
    leftMargin,
    rightMargin,
    skipIfUnchanged: !force,
    isMilestone: force,
  });
  const versions = await listVersions(documentId);

  return NextResponse.json({ version: toVersionSummary(version), versions }, { status: 201 });
}
