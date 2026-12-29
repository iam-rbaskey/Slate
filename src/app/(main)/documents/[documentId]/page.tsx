import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';

import { getDocumentPath, getDocumentSlug } from '@/lib/document-url';
import { getDocumentById } from '@/lib/local-db';

import { Document } from './document';

export const dynamic = 'force-dynamic';

const loadDocument = cache((idOrSlug: string) => getDocumentById(idOrSlug));

function toPlainExcerpt(html: string, maxLength = 155): string {
  const text = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return 'Edit this document in Slate by BASKEYS Studio.';
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

interface DocumentIdPageProps {
  params: Promise<{ documentId: string }>;
}

export async function generateMetadata({ params }: DocumentIdPageProps): Promise<Metadata> {
  const { documentId } = await params;
  const document = await loadDocument(documentId);

  if (!document) {
    return {
      title: 'Document Not Found',
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = getDocumentPath(document);
  const description = toPlainExcerpt(document.content);

  return {
    title: document.title || 'Untitled Document',
    description,
    alternates: {
      canonical: canonicalPath,
    },
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: 'article',
      title: document.title || 'Untitled Document',
      description,
      url: canonicalPath,
    },
    twitter: {
      card: 'summary',
      title: document.title || 'Untitled Document',
      description,
    },
  };
}

const DocumentIdPage = async ({ params }: DocumentIdPageProps) => {
  const { documentId } = await params;
  const document = await loadDocument(documentId);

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
