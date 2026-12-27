import { notFound } from 'next/navigation';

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

  return <Document initialDocument={document} />;
};

export default DocumentIdPage;
