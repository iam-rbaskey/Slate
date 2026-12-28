import { notFound, redirect } from 'next/navigation';

import { getDocumentPath, getDocumentSlug } from '@/lib/document-url';
import { getDocumentById } from '@/lib/local-db';

import { Document } from './document';

export const dynamic = 'force-dynamic';

interface DocumentIdPageProps {
  params: Promise<{ documentId: string }>;
}

const DocumentIdPage = async ({ params }: DocumentIdPageProps) => {
  const { documentId } = await params;
  const document = await getDocumentById(documentId);

  if (!document) {
    notFound();
  }

  // Canonicalize legacy UUIDs or stale title slugs to Option B `/documents/<slug>-<publicId>`.
  if (document.publicId) {
    const canonicalSlug = getDocumentSlug(document.title, document.publicId);
    if (documentId !== canonicalSlug) {
      redirect(getDocumentPath(document));
    }
  }

  return <Document initialDocument={document} />;
};

export default DocumentIdPage;
