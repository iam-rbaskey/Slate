import { NextRequest, NextResponse } from 'next/server';

import { getVersion, listVersions, setVersionMeta, toVersionSummary } from '@/lib/versions-db';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ documentId: string; versionId: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { documentId, versionId } = await params;
  const version = await getVersion(documentId, versionId);
  if (!version) return NextResponse.json({ error: 'Version not found.' }, { status: 404 });
  return NextResponse.json({ version });
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const { documentId, versionId } = await params;

  let body: { isPinned?: unknown; label?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const patch: { isPinned?: boolean; label?: string | null } = {};
  if (typeof body.isPinned === 'boolean') patch.isPinned = body.isPinned;
  if (typeof body.label === 'string' || body.label === null) patch.label = body.label;

  const updated = await setVersionMeta(documentId, versionId, patch);
  if (!updated) {
    return NextResponse.json({ error: 'Version not found.' }, { status: 404 });
  }

  const versions = await listVersions(documentId);
  return NextResponse.json({ version: toVersionSummary(updated), versions });
}
