# Slate by BASKEYS Studio

A modern, desktop- and mobile-ready document editor built by **BASKEYS Studio** with **Next.js 15**, **React 19**, **Tiptap 3**, **Tailwind CSS**, and **Supabase**.

Slate combines rich word-processing formatting, native **Markdown / JSON / code** file reading, **offline editing**, clean **Word (`.docx`) and PDF export**, and **automatic version history** with line-by-line red (`−`) / green (`+`) diffs.

For the full catalog of implemented capabilities, see [FEATURES.md](FEATURES.md).

## Highlights

- **Rich Document Editing:** Live Google Fonts typeface detection (shows the exact font of any selected text across all 24 presets and custom imported fonts, or `Mixed fonts`), inline/block formatting, linked Style Gallery, customizable **text, highlight, and selection `#HEX` colors**, alignment, line spacing, Change Case, links, `/` slash commands, and Notion-style blocks (`Callouts`, multi-column grids, collapsible toggles, `[[Wiki Links]]`, backlinks, and `⋮⋮` block handles).
- **Interactive X & Y Margin Rulers:** Flush graduated horizontal and vertical rulers with shared **`in` / `cm` / `px`** units, draggable **Left, Right, Top, and Bottom** margins, hanging indent, and double-click tab stops.
- **Full Table Customization:** Custom rows × columns (`1–20 × 1–12`), quick presets, X-axis column resize and Y-axis row-height dragging, explicit row height (`px`), distribute columns evenly, merge/split cells, header row & column toggles, sorting (`A–Z` / `Z–A`), themes, width, cell padding, hex fill (`Cell` / `Row` / `Table`), and custom border width/style/color.
- **Multi-Format Reading, Media & Math:** Import `.docx`, `.md`, `.json`, `.txt`, and source code files (via picker or drag-and-drop), inspect live read-only Markdown/JSON structure, insert syntax-aware code blocks, editable SVG charts, KaTeX math equations, freehand drawings, web embeds, images (compressed and uploaded up to **5 MB**), footnotes/endnotes, citations (`APA 7th`, `MLA 9th`, `Chicago`), and a live Table of Contents.
- **Automatic Version History:** Captures edits automatically after **2 minutes** of idle time (plus manual **Save Revision**), stores space-efficient delta patches with periodic full snapshots (coalescing window: `5 min`, snapshot interval: `10`, retention: `50` versions/doc), displays red (`−`) / green (`+`) inline diffs, and supports pinning, labeling, restoring, and duplicating past versions.
- **Clean Export & Import:**
  - **PDF (`.pdf`)** — Dedicated **Export as PDF** options dialog (paper size, orientation, margins, scale, header/footer, page numbers, colors/fills, watermark, footnotes, live preview) rendered through an isolated print iframe containing only document content.
  - **Word (`.docx`)** — High-fidelity import (`mammoth`) and export (`docx`) preserving fonts, sizes, colors, lists, styled tables, merges, images, margins, headers/footers, page numbers, and footnotes.
  - Also exports **`.odt`**, **`.rtf`**, **`.md`**, **`.json`**, **`.html`**, and **`.txt`**.
- **Suggesting Mode, Proofing & Accessibility:** Track changes with Accept/Reject, Find & Replace (`⌘F` / `⌘H`), readability & AutoCorrect dialog, thesaurus helper, Word Count & Stats, and Accessibility Checker.
- **Offline Editing & PWA Support:** Saves edits locally in IndexedDB (`pending_patches` + `cached_docs`) with a synchronous `localStorage` fallback when offline, hydrates unsynced changes on reload, and auto-syncs on reconnect. Includes a Web App Manifest and Service Worker (`public/sw.js`) for production builds.
- **Mobile-Responsive & Liquid-Glass UI:** Fixed navbar (`Home`, `File`, `Edit`, `Insert`, `Format`, `View`, `Document`, `Version`, `Help`) driving the left menu and dynamic right properties panel, custom themed dropdowns (`ThemedSelect`), animated **Light / Dark** slider switch, full-window custom right-click menu, one-time Welcome popup highlighting Slate's distinctive features, **mobile reflow view** (full-width/full-height sheet, collapsed bottom-sheet panel, safe-area & soft-keyboard handling), and optional Print Layout toggle on phones.
- **Workspace, URLs & SEO:** Home dashboard with `All`, `Starred`, and `Trash` views, folders, sorting, list/grid views, starter & custom templates, `⌘K` Quick Jump, Free-plan tracking (`10 docs/month`, `30-day` expiry badges, no feature gating), canonical human-readable URLs (`/documents/<slug>-<publicId>`), plus `robots.txt`, `sitemap.xml`, Open Graph/Twitter metadata, and `WebApplication` JSON-LD.

## Tech Stack

- **Framework:** Next.js `15.5.28` (App Router, TypeScript) & React `19.3.1`
- **Editor Engine:** Tiptap `3.34.0` + `tiptap-extension-resize-image` + custom ProseMirror extensions
- **UI & Visualization:** Tailwind CSS `3.4.1`, Radix UI, Lucide Icons, KaTeX, Sonner
- **Import / Export:** `docx` (`9.21.0`), `mammoth` (`1.13.1`), `jszip` (`3.10.2`)
- **State & URL Params:** Zustand (`5.1.0`) & `nuqs` (`2.10.3`)
- **Database & Storage:** Supabase Postgres (`documents`, `document_versions`, `user_plans`, `custom_templates`) & Supabase Storage (`document-images`, 5 MB upload limit) via `@supabase/supabase-js` and `@supabase/ssr`

## Project Structure

```text
.
├── supabase/
│   ├── config.jsonc          # Supabase project configuration
│   └── migrations/           # 6 SQL migrations (documents, versions, plans, nested pages, public_id)
├── public/                   # Logo, template preview SVGs, manifest.json, sw.js
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   ├── (home)/       # SSR dashboard, templates, search, folders, list/grid table, SEO JSON-LD
│   │   │   └── documents/
│   │   │       └── [documentId]/  # Editor, navbar, left/right panels, X/Y rulers, PDF dialog, context menu
│   │   ├── api/
│   │   │   ├── documents/         # CRUD, restore, backlinks, versions, diff, version restore routes
│   │   │   ├── templates/         # Custom templates CRUD routes
│   │   │   └── uploads/           # Image uploads to Supabase Storage (`document-images`)
│   │   ├── globals.css
│   │   ├── layout.tsx        # Theme/selection bootstrap, viewport, global SEO metadata
│   │   ├── not-found.tsx     # Server wrapper with 404 SEO metadata (+ not-found-client.tsx)
│   │   ├── robots.ts         # /robots.txt generator
│   │   └── sitemap.ts        # /sitemap.xml generator
│   ├── components/           # Code/chart/math/embed/diff views, quick switcher, theme toggle, UI primitives
│   ├── config/               # Site URL helper, SEO metadata, editor dimensions
│   ├── constants/            # Starter document templates
│   ├── extensions/           # Custom Tiptap extensions (tables, callouts, columns, math, track changes, etc.)
│   ├── hooks/                # Debounce & URL search param hooks
│   ├── lib/                  # DB/API helpers, offline store, PDF & DOCX I/O, diff, version patches, plans
│   ├── store/                # Zustand editor state store
│   └── types/                # Shared document & page settings types
├── FEATURES.md               # Complete feature inventory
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

Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local` or share secret keys):

```env
# Set to your production domain for canonical URLs, sitemap.xml, robots.txt, and Open Graph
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

Open [http://localhost:3000](http://localhost:3000).

> **Where documents are saved:** Documents, version history, plans, and custom templates live in **Supabase Postgres** (`documents`, `document_versions`, `user_plans`, `custom_templates`). Uploaded images live in **Supabase Storage** (`document-images`). Offline edits are cached locally in IndexedDB until reconnected.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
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

## Notes

- **Upcoming security phase:** Authentication, owner-scoped Row Level Security (RLS), server-enforced plan quotas, and scheduled expiry cleanup are planned next.
- **Document indexing:** Individual `/documents/*` routes carry dynamic metadata with `robots: noindex, nofollow` by default so private drafts are not indexed by search engines.

## Maintained By

**BASKEYS Studio**

## License

This project is licensed under the [MIT License](LICENSE).
