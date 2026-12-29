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
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fcfcfc' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

export const metadata: Metadata = {
  ...siteConfig,
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Slate',
    statusBarStyle: 'default',
  },
};

const themeInitScript = `
(function(){try{var k='slate:theme';var m=localStorage.getItem(k);var d=m==='dark'||((!m||m==='system')&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';var sc=localStorage.getItem('slate:selection-color')||'#7272AB';var h=sc.replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];if(/^[0-9a-fA-F]{6}$/.test(h)){var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);document.documentElement.style.setProperty('--doc-selection-bg','rgba('+r+','+g+','+b+',0.34)');document.documentElement.style.setProperty('--doc-selection-solid','#'+h);}}catch(e){}})();
`;

export default function RootLayout({ children }: Readonly<PropsWithChildren>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={cn('antialiased', inter.className)}>
        <AppBootstrap />
        <NuqsAdapter>
          <Toaster theme="system" position="top-right" closeButton />

          {children}
        </NuqsAdapter>
      </body>
    </html>
  );
}
