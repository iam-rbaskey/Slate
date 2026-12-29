'use client';

import { ArrowLeft, FileQuestion, Home } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

export const NotFoundClient = () => {
  const router = useRouter();

  return (
    <div className="workspace-ambient flex min-h-[100dvh] flex-col items-center justify-center p-4 text-[var(--ws-text)]">
      <div className="max-w-xl space-y-6 text-center">
        <FileQuestion className="mx-auto size-20 text-[#7272AB]" />

        <h1 className="text-4xl font-bold">404 - Page Not Found</h1>
        <p className="text-lg text-[var(--ws-text-secondary)]">
          Oops! It looks like the page you&apos;re looking for doesn&apos;t exist. Maybe it was moved or renamed?
        </p>

        <div className="flex items-center justify-center space-x-4">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="size-4" />
            Go Back
          </Button>

          <Button asChild className="bg-[#7272AB] text-[#FCFCFC] hover:bg-[#7272AB]/90">
            <Link href="/">
              <Home className="size-4" />
              Return to Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};
