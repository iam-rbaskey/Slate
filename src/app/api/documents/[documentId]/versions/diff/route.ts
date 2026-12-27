import { NextRequest, NextResponse } from 'next/server';

import { computeLineDiff } from '@/lib/diff';
import { htmlToMarkdown } from '@/lib/importers';
import { getDocumentById } from '@/lib/local-db';
import { ensureInitialVersion, getVersion, toVersionSummary } from '@/lib/versions-db';
import type { DiffMode, VersionDiffResponse } from '@/types/document';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ documentId: string }>;
}

const VALID_MODES = new Set<DiffMode>(['text', 'json', 'html']);

function pickSnapshotText(snapshot: { content: string; plainText: string; jsonSnapshot: string }, mode: DiffMode): string {
  if (mode === 'html') return snapshot.content;
  if (mode === 'json') return snapshot.jsonSnapshot || snapshot.plainText;
  return snapshot.plainText;
}

async function resolveDiff(
  documentId: string,
  options: {
    fromId: string;
    toId: string;
    mode: DiffMode;
    workingTitle?: string;
    workingContent?: string;
    workingJson?: string;
  },
): Promise<{ status: number; body: VersionDiffResponse | { error: string } }> {
  const document = await getDocumentById(documentId);
  if (!document) {
    return { status: 404, body: { error: 'Document not found.' } };
  }

  await ensureInitialVersion(document);

  let fromMeta: VersionDiffResponse['from'];
  let fromSnapshot: { content: string; plainText: string; jsonSnapshot: string };

  if (options.fromId === 'empty') {
    fromMeta = {
      id: 'empty',
      versionNumber: 0,
      message: 'Empty',
      title: '',
      createdAt: document.createdAt,
    };
    fromSnapshot = { content: '', plainText: '', jsonSnapshot: '' };
  } else {
    const fromVersion = await getVersion(documentId, options.fromId);
    if (!fromVersion) {
      return { status: 404, body: { error: 'Base version not found.' } };
    }
    fromMeta = toVersionSummary(fromVersion);
    fromSnapshot = fromVersion;
  }

  let toMeta: VersionDiffResponse['to'];
  let toSnapshot: { content: string; plainText: string; jsonSnapshot: string };

  if (options.toId === 'working') {
    const content = options.workingContent ?? document.content;
    const title = options.workingTitle ?? document.title;
    toMeta = {
      id: 'working',
      versionNumber: null,
      message: 'Uncommitted working copy',
      title,
      createdAt: Date.now(),
    };
    toSnapshot = {
      content,
      plainText: htmlToMarkdown(content),
      jsonSnapshot: options.workingJson ?? '',
    };
  } else {
    const toVersion = await getVersion(documentId, options.toId);
    if (!toVersion) {
      return { status: 404, body: { error: 'Target version not found.' } };
    }
    toMeta = toVersionSummary(toVersion);
    toSnapshot = toVersion;
  }

  const diff = computeLineDiff(pickSnapshotText(fromSnapshot, options.mode), pickSnapshotText(toSnapshot, options.mode));

  return {
    status: 200,
    body: {
      from: fromMeta,
      to: toMeta,
      mode: options.mode,
      additions: diff.additions,
      deletions: diff.deletions,
      lines: diff.lines,
    },
  };
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;
  const searchParams = req.nextUrl.searchParams;
  const fromId = searchParams.get('from') ?? 'empty';
  const toId = searchParams.get('to') ?? 'working';
  const rawMode = searchParams.get('mode') ?? 'text';
  const mode: DiffMode = VALID_MODES.has(rawMode as DiffMode) ? (rawMode as DiffMode) : 'text';

  const result = await resolveDiff(documentId, { fromId, toId, mode });
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const { documentId } = await params;

  let body: {
    from?: unknown;
    to?: unknown;
    mode?: unknown;
    workingTitle?: unknown;
    workingContent?: unknown;
    workingJson?: unknown;
  } = {};

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const fromId = typeof body.from === 'string' ? body.from : 'empty';
  const toId = typeof body.to === 'string' ? body.to : 'working';
  const rawMode = typeof body.mode === 'string' ? body.mode : 'text';
  const mode: DiffMode = VALID_MODES.has(rawMode as DiffMode) ? (rawMode as DiffMode) : 'text';

  const result = await resolveDiff(documentId, {
    fromId,
    toId,
    mode,
    workingTitle: typeof body.workingTitle === 'string' ? body.workingTitle : undefined,
    workingContent: typeof body.workingContent === 'string' ? body.workingContent : undefined,
    workingJson: typeof body.workingJson === 'string' ? body.workingJson : undefined,
  });

  return NextResponse.json(result.body, { status: result.status });
}
