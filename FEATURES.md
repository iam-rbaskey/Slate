# SLATE — Existing Features

**SLATE** (*A Unit of BASKEYS Studio*) is a web-based document editor built with **Next.js 15**, **React 19**, **Tiptap**, **Tailwind CSS**, and **Supabase**. This document lists all features currently implemented in the application.

---

## 1. Rich Text & Typography
- Full Tiptap WYSIWYG editing with continuous page layout and live cursor/selection handling
- Font family picker (Google Fonts loaded on demand) with live typeface previews
- Font size stepper (`- / +`), direct numeric input, and preset sizes (`11px`–`64px`)
- Paragraph styles: Normal text, Heading 1–6, Blockquote, Code Block
- Inline formatting: Bold, Italic, Underline, Strikethrough, Inline Code, Superscript, Subscript, Clear Formatting
- Customizable **Text Color**, **Highlight Color**, and **Selection Color** (persisted locally), each supporting curated swatches, a native color picker, and custom `#HEX` input
- Text alignment: Left, Center, Right, Justify
- Line spacing presets (`1.0×`–`2.0×`) and indentation (Indent / Outdent)
- Change Case utility: Sentence case, lowercase, UPPERCASE, Title Case
- Hyperlink insertion, editing, and removal with autolink detection
- Linked **Style Gallery** with customizable typography presets scoped to the active document
- Floating inline bubble menu on text selection and `/` slash command menu

---

## 2. Lists & Structured Content
- Bullet lists (including custom dash, arrow, and checkmark styles)
- Numbered lists (decimal, uppercase Roman, and legal multi-level `1.1.1`)
- Nested interactive Task Lists / Checklists
- **Callouts** (Info, Tip, Warning, Success)
- **Multi-column layouts** (2-column and 3-column block grids)
- **Collapsible Toggle Headings** and **Collapsible Toggle Sections**
- Editable inline **Text Boxes**
- Notion-style `⋮⋮` **Block Handle** (move up/down, duplicate, delete, turn into another block)
- **Page Breaks** and **Section Breaks** (orientation/column configuration)

---

## 3. Tables (Full Customization)
- Quick presets (`2×2`, `3×3`, `4×4`, `5×3`) and **custom Rows × Columns** insertion (`1–20` rows, `1–12` columns) with optional header row
- Row management: add above/below, move up/down, delete row, explicit **row height (`px`)**, and interactive **Y-axis row-height dragging**
- Column management: add left/right, delete column, **distribute columns evenly**, and interactive **X-axis column resizing**
- Cell controls: merge cells, split cell, horizontal alignment (`Left`/`Center`/`Right`), vertical alignment (`Top`/`Middle`/`Bottom`), cell padding presets (`Compact`/`Normal`/`Spacious`/`Extra`)
- Custom cell fill color (with `#HEX` input), plus **Fill Row** and **Fill Table** actions
- Full border customization: width (`0–4 px`), style (`Solid`/`Dashed`/`Dotted`/`Double`/`None`), and custom `#HEX` border color
- Table style themes: `Default`, `Striped`, `Minimal`, `Accent`, `Gridless`
- Table width (`50%`, `75%`, `100%`), toggle header row, toggle header column
- Column sorting (`A–Z` / `Z–A`, numeric-aware)

---

## 4. Media, Code, Markdown, JSON & Data
- **Images**: upload from device (paste, drag-drop, or picker), automatic compression, Supabase Storage (`document-images` bucket, 5 MB limit), wrap modes (`inline`, `left`, `right`, `center`), rotate `90°`, alt text, sizing, border/shadow, and captions
- **Code Blocks**: syntax-aware language selection (`CODE_LANGUAGES`), tab indentation, one-click copy, JSON pretty-format, and convert-to-paragraph
- **Structure Inspection**: read-only live Markdown and JSON preview with copy support and block counts (without replacing the rich editor)
- **Charts**: inline editable SVG charts (`Bar`, `Line`, `Pie`) with live row editing
- **Math Equations**: inline and block **KaTeX** LaTeX math rendering
- **Drawing Canvas**: freehand sketch dialog inserted as an image
- **Web Embeds & Bookmarks**: safe `https://` embeds (YouTube, Loom, Figma, Maps, and webpage bookmarks)
- **Special Characters** symbol picker and **Reusable Snippets** dialog

---

## 5. Page Layout, Rulers & References
- Paper sizes: `Letter`, `A4`, `Legal`, `A5`
- Orientation: `Portrait`, `Landscape`
- Multi-column page layout (`1–3` columns) and page border styles (`None`, `Thin`, `Double`, `Accent`)
- **Interactive Horizontal (X-axis) & Vertical (Y-axis) Rulers**:
  - Unit switcher shared across both axes: **`in`**, **`cm`**, **`px`**
  - Shaded margin zones and live drag readout tooltips with alignment guide lines
  - Drag **Left Margin**, **Right Margin**, **Hanging Indent**, **Top Margin**, and **Bottom Margin**
  - Double-click horizontal ruler to place/remove **Tab Stops** (`left`, `center`, `right`, `decimal`)
  - Scaled cleanly at all zoom levels (`50%`–`200%`)
- Multi-page visual dividers with `Page X of Y`
- Click-to-edit **Headers & Footers**, different first-page & odd/even options, page numbers, and customizable **Watermarks**
- Cover page presets, Notion-style **Page Emoji Icon**, **Gradient Cover Banner**, document **Status** (`Draft`, `In Review`, `Final`), folders, and tags
- **Live Table of Contents** auto-generated from headings
- Auto-renumbering **Footnotes / Endnotes**
- **Citations & Bookmarks** (`APA 7th`, `MLA 9th`, `Chicago`) and bibliography insertion
- `[[` **Wiki Links** and live **Backlinks Panel**

---

## 6. Proofing, Review & Accessibility
- **Suggesting Mode / Track Changes**: visual insertion/deletion marks, per-change Accept/Reject, Accept All / Reject All
- **Find & Replace** (`⌘F` / `⌘H`) with active match highlighting
- **Proofing & Readability** dialog: readability stats, custom dictionary, AutoCorrect rules, thesaurus/synonyms, and opt-in translation prompt helper
- **Accessibility Checker** dialog
- **Word Count & Stats** (`Words`, `Characters`, `Pages`, `Reading Time`, selection counts)
- Formatting Marks toggle (`¶`), Focus Mode, and Dark Page Canvas view-only toggle

---

## 7. Version History & Change Tracking
- Automatic revision capture after **2 minutes** of editing idle time (and manual **Save Revision** with optional note)
- Storage-optimized **delta patches** with periodic full snapshots (coalescing window and snapshot promotion before pruning)
- Inline **Red (`−`) / Green (`+`) diff viewer** comparing any two versions or current draft (`Words` or `Markup` mode)
- Pin versions, label/name versions, restore previous versions, and duplicate any version into a new document copy
- Full-screen **Version History Dialog** with visual preview

---

## 8. Import & Export
- **Import**: `.docx` (Word via `mammoth`), `.md` (Markdown), `.json`, and source code files (via file picker or drag-and-drop)
- **Export**:
  - **PDF (`.pdf`)** — dedicated **Export as PDF** options dialog (filename, paper size, orientation, margin presets/custom, scale, header/footer, page numbers, backgrounds/highlights, watermark, footnotes, live page preview) rendered via an isolated print iframe containing only document content
  - **Word (`.docx`)** — high-fidelity export preserving paper dimensions, orientation, margins, columns, fonts, sizes, colors (hex & `rgb()`), highlights, superscript/subscript, hyperlinks, nested/ordered/bullet/task lists, styled tables (merges, borders, shading, padding, row heights, header rows), images, blockquotes, code blocks, headers/footers, page numbers, and footnotes
  - **OpenDocument (`.odt`)**
  - **Rich Text (`.rtf`)**
  - **Markdown (`.md`)**
  - **JSON (`.json`)**
  - **HTML (`.html`)**
  - **Plain Text (`.txt`)**

---

## 9. Workspace, Dashboard & URLs
- Home dashboard with `All`, `Starred`, and `Trash` (soft-delete & restore/permanent delete) views
- Folders, search, sort (`Last updated`, `Date created`, `Name A–Z / Z–A`), and List/Grid toggle
- Starter templates gallery and user-saved **Custom Templates** (`/api/templates`)
- Free-plan storage tracking UI (`10 docs/month` counter and `30-day` expiry badges) with no editor feature locks
- `⌘K` **Quick Switcher** across documents and editor actions
- Option B human-readable canonical document URLs (`/documents/<slug>-<publicId>`) with automatic live slug sync on rename

---

## 10. Offline Editing & PWA Support
- IndexedDB (`slate-offline` v2) storing both `pending_patches` and `cached_docs`, backed by a synchronous `localStorage` fallback mirror
- Immediate local saving when offline (skips failing network requests), auto-hydrates unsynced edits on reload, and auto-syncs to Supabase upon reconnect
- Service Worker (`public/sw.js`) and Web App Manifest (`public/manifest.json`) for app-shell and previously visited document caching in production builds

---

## 11. Interface, Navigation & Themes
- **Light / Dark** animated slider switch (plus system initialization) with zero flash on load
- Liquid-glass / glassmorphism workspace styling using locked palette (`#000000`, `#2F2F2F`, `#7272AB`, `#7899D4`, `#FCFCFC`), keeping the `#FCFCFC` paper sheet unblurred and sharp
- Fixed edge-to-edge top navbar with **`Home`** default active tab (no navbar dropdowns)
- **Navbar → Left Toolbar → Right Properties** 3-column master-detail workspace (`Home`, `File`, `Edit`, `Insert`, `Format`, `View`, `Document`, `Version`, `Help`)
- Auto-expanding right context panel filling available free horizontal width beside the page, with compact auto-layout when dragged narrow
- Custom frosted Radix dropdowns (`ThemedSelect`) across the entire app (zero native `<select>` elements)
- Custom themed **right-click context menu** active across the entire document editor window (clipboard, formatting strip, style/alignment/lists/case/insert submenus, contextual table/image/code actions, find, stats, save revision, PDF export)
- Top-right accent toast notifications (`Sonner`)
- Centered footer brand attribution: *A Unit of BASKEYS Studio*
- Keyboard shortcuts: `⌘B`, `⌘I`, `⌘U`, `⌘Z`, `⌘⇧Z`, `⌘F` / `⌘H`, `⌘K`, `⌘P`, `⌘/`

---

## 12. Technical & Persistence Architecture
- **Frontend**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Zustand, Radix UI
- **Editor Engine**: Tiptap 3 with custom ProseMirror extensions (`src/extensions/`)
- **Backend / Database**: Supabase Postgres (`documents`, `document_versions`, `user_plans`, `custom_templates`) and Supabase Storage (`document-images`)
- **API Routes**: `/api/documents`, `/api/documents/[documentId]`, `/restore`, `/backlinks`, `/versions`, `/versions/diff`, `/versions/[versionId]`, `/versions/[versionId]/restore`, `/api/templates`, `/api/uploads`

> *Note: Authentication, owner-scoped RLS policies, and server-enforced plan quotas are planned for the upcoming security phase.*
