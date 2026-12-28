import { NextRequest, NextResponse } from 'next/server';

import { getDocumentById } from '@/lib/local-db';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const doc = await getDocumentById(documentId);
  if (!doc) {
    return NextResponse.json({ backlinks: [] });
  }

  const supabase = await createClient();
  const patterns = [`content.ilike.%/documents/${doc.id}%`];
  if (doc.publicId) {
    patterns.push(`content.ilike.%-${doc.publicId}%`);
  }

  const withPublicId = await supabase
    .from('documents')
    .select('id, public_id, title')
    .neq('id', doc.id)
    .is('deleted_at', null)
    .or(patterns.join(','))
    .order('updated_at', { ascending: false })
    .limit(20);

  if (!withPublicId.error) {
    const items = (withPublicId.data ?? []).map((row) => ({
      id: row.id as string,
      publicId: (row.public_id as string | null) ?? null,
      title: row.title as string,
    }));
    return NextResponse.json({ backlinks: items });
  }

  const fallback = await supabase
    .from('documents')
    .select('id, title')
    .neq('id', doc.id)
    .is('deleted_at', null)
    .ilike('content', `%/documents/${doc.id}%`)
    .order('updated_at', { ascending: false })
    .limit(20);

  return NextResponse.json({ backlinks: fallback.data ?? [] });
}
