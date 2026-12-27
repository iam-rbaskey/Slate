import type { Metadata } from 'next';

export const siteConfig: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_BASE_URL || 'http://localhost:3000'),
  title: 'Docs | BASKEYS Studio',
  description: 'Document, Markdown, JSON, and code snippet workspace with GitHub-style version control, built by BASKEYS Studio.',
  keywords: [
    'baskeys-studio',
    'nextjs',
    'reactjs',
    'tiptap-editor',
    'supabase',
    'markdown-editor',
    'json-viewer',
    'code-snippets',
    'version-control',
    'diff-viewer',
    'shadcn-ui',
    'radix-ui',
    'tailwindcss',
    'typescript',
  ] as Array<string>,
  authors: {
    name: 'BASKEYS Studio',
  },
} as const;
