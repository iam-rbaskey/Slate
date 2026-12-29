import type { Metadata } from 'next';

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_BASE_URL?.trim() || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

const SITE_URL = getSiteUrl();
const SITE_NAME = 'Slate';
const SITE_TITLE = 'Slate — Free Online Document Editor by BASKEYS Studio';
const SITE_DESCRIPTION =
  'Write, format, and organize documents with automatic change history, offline writing, Markdown and JSON reading, interactive rulers, and clean Word and PDF exports.';

export const siteConfig: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: SITE_TITLE,
    template: '%s | Slate',
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'Slate',
    'BASKEYS Studio',
    'online document editor',
    'free word processor',
    'document editor with version history',
    'offline document editor',
    'google docs alternative',
    'microsoft word alternative',
    'markdown reader',
    'json viewer',
    'docx import export',
    'clean pdf export',
    'rich text editor',
  ],
  authors: [{ name: 'BASKEYS Studio', url: SITE_URL }],
  creator: 'BASKEYS Studio',
  publisher: 'BASKEYS Studio',
  category: 'productivity',
  formatDetection: {
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [
      { url: '/slate_logo.png', type: 'image/png', sizes: '512x512' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/favicon.ico',
    apple: '/slate_logo.png',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/slate_logo.png',
        width: 512,
        height: 512,
        alt: 'Slate Document Editor by BASKEYS Studio',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/slate_logo.png'],
  },
};
