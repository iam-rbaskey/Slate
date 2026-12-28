import { Suspense } from 'react';

import { FullscreenLoader } from '@/components/fullscreen-loader';
import { countMonthlyDocuments, listDocuments } from '@/lib/local-db';

import { HomeClient } from './home-client';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams: Promise<{ search?: string | string[] }>;
}

const HomePage = async ({ searchParams }: HomePageProps) => {
  const params = await searchParams;
  const search = typeof params.search === 'string' ? params.search : '';
  const [initialData, monthlyCreatedCount] = await Promise.all([listDocuments({ search, offset: 0, limit: 5 }), countMonthlyDocuments()]);

  return (
    <Suspense fallback={<FullscreenLoader />}>
      <HomeClient initialData={initialData} initialSearch={search} monthlyCreatedCount={monthlyCreatedCount} />
    </Suspense>
  );
};

export default HomePage;
