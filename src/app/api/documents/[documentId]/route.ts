import { NextRequest, NextResponse } from 'next/server';

import { type DocumentPatch, DocumentValidationError, deleteDocument, getDocumentById, updateDocument } from '@/lib/local-db';
import type { DocumentKind } from '@/types/document';
import type { PageSettings } from '@/types/page-settings';

export const dynamic = 'force-dynamic';

const VALID_KINDS = new Set<DocumentKind>(['doc', 'markdown', 'json', 'code']);

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const document = await getDocumentById(documentId);

  if (!document) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  return NextResponse.json(document);
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const patch: DocumentPatch = {};

  if (typeof body.title === 'string') patch.title = body.title;
  if (typeof body.content === 'string') patch.content = body.content;
  if (typeof body.leftMargin === 'number' && Number.isFinite(body.leftMargin)) patch.leftMargin = body.leftMargin;
  if (typeof body.rightMargin === 'number' && Number.isFinite(body.rightMargin)) patch.rightMargin = body.rightMargin;
  if (typeof body.kind === 'string' && VALID_KINDS.has(body.kind as DocumentKind)) patch.kind = body.kind as DocumentKind;
  if (typeof body.language === 'string') patch.language = body.language;
  if (typeof body.folder === 'string' || body.folder === null) patch.folder = body.folder;
  if (typeof body.isStarred === 'boolean') patch.isStarred = body.isStarred;
  if (body.pageSettings && typeof body.pageSettings === 'object') {
    patch.pageSettings = body.pageSettings as Partial<PageSettings>;
  }
  if (typeof body.deletedAt === 'string' || body.deletedAt === null) {
    patch.deletedAt = body.deletedAt;
  }

  try {
    const updated = await updateDocument(documentId, patch);

    if (!updated) {
      return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof DocumentValidationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to update document.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const permanent = req.nextUrl.searchParams.get('permanent') === 'true';
  const deleted = await deleteDocument(documentId, { permanent });

  if (!deleted) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  return NextResponse.json({ id: documentId, permanent });
}
