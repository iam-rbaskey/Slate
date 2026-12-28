import { NextRequest, NextResponse } from 'next/server';

import { DocumentValidationError, createDocument, listDocuments } from '@/lib/local-db';
import type { DocumentKind } from '@/types/document';
import type { PageSettings } from '@/types/page-settings';

export const dynamic = 'force-dynamic';

const VALID_KINDS = new Set<DocumentKind>(['doc', 'markdown', 'json', 'code']);

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const search = searchParams.get('search') ?? '';
  const offsetParam = Number(searchParams.get('offset') ?? '0');
  const limitParam = Number(searchParams.get('limit') ?? '5');
  const rawView = searchParams.get('view') ?? 'all';
  const view = rawView === 'starred' || rawView === 'trash' ? rawView : 'all';
  const folder = searchParams.get('folder') ?? '';

  const offset = Number.isFinite(offsetParam) ? offsetParam : 0;
  const limit = Number.isFinite(limitParam) ? limitParam : 5;

  const result = await listDocuments({ search, offset, limit, view, folder });
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  let body: {
    title?: unknown;
    initialContent?: unknown;
    kind?: unknown;
    language?: unknown;
    folder?: unknown;
    pageSettings?: unknown;
  } = {};

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const title = typeof body.title === 'string' ? body.title : undefined;
  const initialContent = typeof body.initialContent === 'string' ? body.initialContent : undefined;
  const kind = typeof body.kind === 'string' && VALID_KINDS.has(body.kind as DocumentKind) ? (body.kind as DocumentKind) : undefined;
  const language = typeof body.language === 'string' ? body.language : undefined;
  const folder = typeof body.folder === 'string' || body.folder === null ? body.folder : undefined;
  const pageSettings =
    body.pageSettings && typeof body.pageSettings === 'object' ? (body.pageSettings as Partial<PageSettings>) : undefined;

  try {
    const document = await createDocument({ title, initialContent, kind, language, folder, pageSettings });
    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    if (error instanceof DocumentValidationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to create document.' }, { status: 500 });
  }
}
