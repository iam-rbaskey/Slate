import { NextRequest, NextResponse } from 'next/server';

import { createCustomTemplate, listCustomTemplates } from '@/lib/templates-db';
import type { DocumentKind } from '@/types/document';

export const dynamic = 'force-dynamic';

const VALID_KINDS = new Set<DocumentKind>(['doc', 'markdown', 'json', 'code']);

export async function GET() {
  const templates = await listCustomTemplates();
  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  let body: { title?: unknown; content?: unknown; kind?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const title = typeof body.title === 'string' ? body.title : 'Untitled Template';
  const content = typeof body.content === 'string' ? body.content : '';
  const kind = typeof body.kind === 'string' && VALID_KINDS.has(body.kind as DocumentKind) ? (body.kind as DocumentKind) : 'doc';

  try {
    const template = await createCustomTemplate({ title, content, kind });
    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to save template.' }, { status: 500 });
  }
}
