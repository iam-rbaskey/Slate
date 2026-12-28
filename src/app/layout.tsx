import 'katex/dist/katex.min.css';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { PropsWithChildren } from 'react';

import { AppBootstrap } from '@/components/app-bootstrap';
import { Toaster } from '@/components/ui/sonner';
import { siteConfig } from '@/config';
import { cn } from '@/lib/utils';

import './globals.css';

const inter = Inter({
  subsets: ['latin'],
});

export const viewport: Viewport = {
  themeColor: '#4f46e5',
};

export const metadata: Metadata = {
  ...siteConfig,
  manifest: '/manifest.json',
};

export default function RootLayout({ children }: Readonly<PropsWithChildren>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn('antialiased', inter.className)}>
        <AppBootstrap />
        <NuqsAdapter>
          <Toaster theme="system" closeButton richColors />

          {children}
        </NuqsAdapter>
      </body>
    </html>
  );
}
