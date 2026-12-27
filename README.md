# Docs by BASKEYS Studio

A modern document, Markdown, JSON, and code snippet workspace with built-in **GitHub-style version control** (`+` green insertions / `-` red deletions), built by **BASKEYS Studio** with **Next.js 15**, **Tiptap 3**, **Tailwind CSS**, and **Supabase**.

## Features

- **Rich Document Editing:** Headings (`H1`–`H6`), fonts & sizes (`1–400px`), bold, italic, underline, strikethrough, inline code, text & highlight colors (swatch grid + custom picker + reset), alignment, line height, bullet/ordered/nested task lists, blockquotes, horizontal rules, links, resizable images, and resizable tables.
- **Multi-Format File Support:** Import via button, **`File → Open / Import file...`**, or **drag-and-drop** onto the home screen:
  - **`.json`** — validates and pretty-prints inside a formatted JSON code block with syntax highlighting and a one-click **Format** button (also accepts Tiptap doc JSON inside JSON edit mode).
  - **`.md` / `.markdown`** — converts headings, fenced code blocks, blockquotes, lists, checklists, tables, and inline styles.
  - **Code files** (`.ts`, `.tsx`, `.js`, `.jsx`, `.py`, `.go`, `.rs`, `.java`, `.sql`, `.sh`, `.css`, `.html`, `.xml`, `.yaml`, `.toml`, `.graphql`, etc.) — auto-detects language and opens inside interactive code blocks with a language selector, copy button, and 2-space `Tab` indentation.
- **Three Editor Modes:** Switch between **`Rich`** (WYSIWYG), **`MD`** (live Markdown source edit & apply), and **`JSON`** (syntax-highlighted inspector + edit, format, and apply).
- **GitHub-Style Version Control:**
  - Every document starts automatically at **`v1` (`Initial version`)**.
  - Live uncommitted **`+N` / `-M`** counts appear next to the **`Commit`** button as you edit.
  - Commit named snapshots with a live diff preview (**`Commit`** or **`File → Commit Version`**).
  - Open **`History`** (or **`File → Version History`**) to browse commits, compare **any two versions** (including `Empty` and `Working copy`), switch between **`TEXT`**, **`JSON`**, and **`HTML`** diffs with line numbers and inline word highlights, **Copy Diff** as a unified patch, or **Restore** any previous version (uncommitted edits are backed up first).
- **Export & Print:** Download as **JSON (`.json`)**, **Markdown (`.md`)**, **HTML (`.html`)**, **Text (`.txt`)**, or print / save as **PDF**.
- **Templates & Organization:** Start from blank or 6 built-in templates, search documents by title, paginate, rename (inline or dialog), duplicate/open in new tab, and delete.
- **Interactive Margin Ruler:** Pointer- and keyboard-accessible left/right margin markers with double-click reset.
- **Accessibility & Performance:** SSR home page returning lightweight document summaries, `mtimeMs`-cached storage, `requestAnimationFrame`-coalesced toolbar updates, and keyboard/ARIA labels across controls.

## Tech Stack

- **Framework:** Next.js 15.5 (App Router, TypeScript) & React 19
- **Editor:** Tiptap 3.34 + `tiptap-extension-resize-image`
- **UI:** Tailwind CSS 3.4, Radix UI / shadcn/ui, Lucide Icons, Sonner
- **State & URL Params:** Zustand & `nuqs`
- **Database & Storage:** Supabase Postgres (`documents`, `document_versions`) & Supabase Storage (`document-images`, up to 10 MB) via `@supabase/supabase-js` and `@supabase/ssr`

## Project Structure

```text
.
├── supabase/
│   ├── config.jsonc          # Supabase project configuration
│   └── migrations/           # SQL migrations
├── public/                   # Logo & template preview SVGs
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   ├── (home)/       # SSR dashboard, search, templates, import, table
│   │   │   └── documents/
│   │   │       └── [documentId]/  # Editor, toolbar, ruler, navbar, commit & history UI
│   │   ├── api/
│   │   │   ├── documents/         # CRUD + versions, diff, and restore routes
│   │   │   └── uploads/           # Image uploads to Supabase Storage (`document-images`)
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/           # CodeBlock view, DiffViewer, dialogs, shadcn/ui primitives
│   ├── config/               # Editor dimensions & BASKEYS Studio metadata
│   ├── constants/            # Document templates
│   ├── extensions/           # Custom Tiptap font-size & line-height extensions
│   ├── hooks/                # Debounce & URL search param hooks
│   ├── lib/                  # local-db, versions-db, diff, importers, code-languages, supabase/
│   ├── store/                # Zustand editor state store
│   └── types/                # Shared TypeScript types
├── .env.example
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase values (never commit `.env.local` or share secret keys):

```env
NEXT_PUBLIC_APP_BASE_URL="http://localhost:3000"

# Supabase (public)
NEXT_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
SUPABASE_JWKS_URL="https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json"

# Supabase (server-only secrets — fill locally as needed)
SUPABASE_SECRET_KEY=""
DATABASE_URL=""
```

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (if port `3000` is in use, run `npx next dev -p 3005`).

> **Where documents are saved:** Documents and version history live in **Supabase Postgres** (`public.documents` and `public.document_versions`), and uploaded images are stored in **Supabase Storage** (`document-images`).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint (flat config with TypeScript, React, Next & Prettier) |
| `npm run lint:fix` | Auto-fix lint issues |
| `npm run format` | Check formatting with Prettier |
| `npm run format:fix` | Format files with Prettier |

## Supabase CLI Workflow

```bash
npx supabase login                              # Authenticate the CLI
npx supabase link --project-ref <project-ref>   # Link to your Supabase project
npx supabase migration new <name>               # Create a new SQL migration
npx supabase db push --dry-run --remote         # Preview pending migrations
npx supabase db push --yes --remote             # Apply migrations to hosted DB
npx supabase db advisors --remote               # Run security & performance checks
```

## Maintained By

**BASKEYS Studio**

## License

This project is licensed under the [MIT License](LICENSE).
