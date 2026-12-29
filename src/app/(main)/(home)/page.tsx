import type { Metadata } from 'next';
import { Suspense } from 'react';

import { FullscreenLoader } from '@/components/fullscreen-loader';
import { getSiteUrl } from '@/config';
import { countMonthlyDocuments, listDocuments } from '@/lib/local-db';

import { HomeClient } from './home-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

interface HomePageProps {
  searchParams: Promise<{ search?: string | string[] }>;
}

const HomePage = async ({ searchParams }: HomePageProps) => {
  const params = await searchParams;
  const search = typeof params.search === 'string' ? params.search : '';
  const [initialData, monthlyCreatedCount] = await Promise.all([listDocuments({ search, offset: 0, limit: 5 }), countMonthlyDocuments()]);

  const siteUrl = getSiteUrl();
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Slate',
    url: siteUrl,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description:
      'Online document editor by BASKEYS Studio featuring automatic change history with line-by-line diffs, offline editing, Markdown and JSON reading, interactive rulers, and clean Word and PDF exports.',
    image: `${siteUrl}/slate_logo.png`,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    publisher: {
      '@type': 'Organization',
      name: 'BASKEYS Studio',
      url: siteUrl,
      logo: `${siteUrl}/slate_logo.png`,
    },
    featureList: [
      'Automatic version history with red and green diffs',
      'Offline document editing with automatic sync',
      'Markdown, JSON, and source code file reading',
      'Interactive horizontal and vertical margin rulers',
      'Customizable PDF and Word (.docx) export',
      'Rich tables, charts, math equations, and templates',
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <Suspense fallback={<FullscreenLoader />}>
        <HomeClient initialData={initialData} initialSearch={search} monthlyCreatedCount={monthlyCreatedCount} />
      </Suspense>
    </>
  );
};

export default HomePage;
