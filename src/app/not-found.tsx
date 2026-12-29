import type { Metadata } from 'next';

import { NotFoundClient } from './not-found-client';

export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'The requested page could not be found on Slate.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFoundPage() {
  return <NotFoundClient />;
}
