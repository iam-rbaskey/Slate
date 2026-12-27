import { Suspense } from 'react';

import { FullscreenLoader } from '@/components/fullscreen-loader';
import { listDocuments } from '@/lib/local-db';

import { HomeClient } from './home-client';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams: Promise<{ search?: string | string[] }>;
}

const HomePage = async ({ searchParams }: HomePageProps) => {
  const params = await searchParams;
  const search = typeof params.search === 'string' ? params.search : '';
  const initialData = await listDocuments({ search, offset: 0, limit: 5 });

  return (
    <Suspense fallback={<FullscreenLoader />}>
      <HomeClient initialData={initialData} initialSearch={search} />
    </Suspense>
  );
};

export default HomePage;
