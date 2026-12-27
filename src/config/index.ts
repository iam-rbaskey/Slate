import type { Metadata } from 'next';

export const siteConfig: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_BASE_URL || 'http://localhost:3000'),
  title: 'Slate | BASKEYS Studio',
  description:
    'Feature-rich document editor with Microsoft Word-class formatting, file import, and automatic version history by BASKEYS Studio.',
  keywords: [
    'slate',
    'baskeys-studio',
    'document-editor',
    'word-processor',
    'nextjs',
    'reactjs',
    'tiptap-editor',
    'supabase',
    'markdown-import',
    'json-import',
    'code-snippets',
    'version-history',
    'tailwindcss',
    'typescript',
  ] as Array<string>,
  authors: {
    name: 'BASKEYS Studio',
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
    title: 'Slate | BASKEYS Studio',
    description: 'Feature-rich document editor by BASKEYS Studio.',
    images: ['/slate_logo.png'],
  },
} as const;
