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

  let body: { message?: unknown; title?: unknown; content?: unknown; jsonSnapshot?: unknown; force?: unknown } = {};
  try {
    body = (await req.json()) as { message?: unknown; title?: unknown; content?: unknown; jsonSnapshot?: unknown; force?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const title = typeof body.title === 'string' ? body.title : document.title;
  const content = typeof body.content === 'string' ? body.content : document.content;
  const message = typeof body.message === 'string' ? body.message : undefined;
  const jsonSnapshot = typeof body.jsonSnapshot === 'string' ? body.jsonSnapshot : undefined;
  const force = body.force === true;

  if (title !== document.title || content !== document.content) {
    await updateDocument(documentId, { title, content });
  }

  await ensureInitialVersion(document);
  const version = await createVersion(documentId, {
    message,
    title,
    content,
    jsonSnapshot,
    skipIfUnchanged: !force,
  });
  const versions = await listVersions(documentId);

  return NextResponse.json({ version: toVersionSummary(version), versions }, { status: 201 });
}
