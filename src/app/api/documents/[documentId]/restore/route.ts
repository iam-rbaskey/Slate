import { NextRequest, NextResponse } from 'next/server';

import { restoreTrashedDocument } from '@/lib/local-db';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

export async function POST(_req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const restored = await restoreTrashedDocument(documentId);

  if (!restored) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  return NextResponse.json(restored);
}
