import { NextRequest, NextResponse } from 'next/server';

import { deleteCustomTemplate } from '@/lib/templates-db';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ templateId: string }>;
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { templateId } = await params;
  const deleted = await deleteCustomTemplate(templateId);
  if (!deleted) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
  return NextResponse.json({ id: templateId });
}
