import { NextRequest, NextResponse } from 'next/server';

import { createDocument, listDocuments } from '@/lib/local-db';
import type { DocumentKind } from '@/types/document';

export const dynamic = 'force-dynamic';

const VALID_KINDS = new Set<DocumentKind>(['doc', 'markdown', 'json', 'code']);

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const search = searchParams.get('search') ?? '';
  const offsetParam = Number(searchParams.get('offset') ?? '0');
  const limitParam = Number(searchParams.get('limit') ?? '5');

  const offset = Number.isFinite(offsetParam) ? offsetParam : 0;
  const limit = Number.isFinite(limitParam) ? limitParam : 5;

  const result = await listDocuments({ search, offset, limit });
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  let body: { title?: unknown; initialContent?: unknown; kind?: unknown; language?: unknown; jsonSnapshot?: unknown } = {};

  try {
    body = (await req.json()) as { title?: unknown; initialContent?: unknown; kind?: unknown; language?: unknown; jsonSnapshot?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const title = typeof body.title === 'string' ? body.title : undefined;
  const initialContent = typeof body.initialContent === 'string' ? body.initialContent : undefined;
  const kind = typeof body.kind === 'string' && VALID_KINDS.has(body.kind as DocumentKind) ? (body.kind as DocumentKind) : undefined;
  const language = typeof body.language === 'string' ? body.language : undefined;
  const jsonSnapshot = typeof body.jsonSnapshot === 'string' ? body.jsonSnapshot : undefined;

  const document = await createDocument({ title, initialContent, kind, language, jsonSnapshot });
  return NextResponse.json(document, { status: 201 });
}
