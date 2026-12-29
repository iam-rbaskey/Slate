export type PaperSize = 'letter' | 'a4' | 'legal' | 'a5';
export type PageOrientation = 'portrait' | 'landscape';
export type PageBorderStyle = 'none' | 'thin' | 'double' | 'accent';
export type CitationStyle = 'apa' | 'mla' | 'chicago';
export type NotePlacement = 'footnote' | 'endnote';
export type TabStopAlign = 'left' | 'center' | 'right' | 'decimal';
export type DocStatus = '' | 'draft' | 'review' | 'final';

export interface TabStop {
  id: string;
  position: number; // px from left edge of page
  align: TabStopAlign;
}

export interface StyleDefinition {
  fontFamily?: string;
  fontSize?: string; // e.g. '11pt' or '24px'
  color?: string;
  fontWeight?: string;
  lineHeight?: string;
  marginTop?: string;
  marginBottom?: string;
}

export interface DocumentStyles {
  normal: StyleDefinition;
  h1: StyleDefinition;
  h2: StyleDefinition;
  h3: StyleDefinition;
  quote: StyleDefinition;
}

export interface CitationItem {
  id: string;
  type: 'book' | 'journal' | 'website';
  author: string;
  year: string;
  title: string;
  source: string;
  url?: string;
}

export interface FootnoteItem {
  id: string;
  text: string;
}

export interface PageSettings {
  paperSize: PaperSize;
  orientation: PageOrientation;
  topMargin: number; // px
  bottomMargin: number; // px
  pageColor: string;
  pageBorder: PageBorderStyle;
  columns: 1 | 2 | 3;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
  watermarkText: string;
  watermarkOpacity: number; // 0.05 to 0.4
  // Tier 1 multi-page & header/footer options
  differentFirstPage: boolean;
  oddEvenHeaders: boolean;
  firstPageHeader: string;
  firstPageFooter: string;
  evenHeader: string;
  evenFooter: string;
  // Tier 2 linked document styles & ruler tabs
  documentStyles: DocumentStyles;
  tabStops: TabStop[];
  hangingIndent: number; // px
  // Tier 3 references & notes
  citations: CitationItem[];
  citationStyle: CitationStyle;
  footnotes: FootnoteItem[];
  notePlacement: NotePlacement;
  // Tier 4 view option (never affects print)
  darkPageCanvas: boolean;
  // Notion-style page header & properties (stored in page_settings, 0 extra HTML bytes)
  pageIcon: string;
  coverPreset: string;
  coverUrl: string;
  docStatus: DocStatus;
  tags: string[];
}

export const DEFAULT_DOCUMENT_STYLES: DocumentStyles = {
  normal: { fontFamily: 'Inter', fontSize: '18px', color: '#0f172a', fontWeight: '400', lineHeight: '1.6' },
  h1: {
    fontFamily: 'Inter',
    fontSize: '31px',
    color: '#0f172a',
    fontWeight: '700',
    lineHeight: '1.2',
    marginTop: '28px',
    marginBottom: '12px',
  },
  h2: {
    fontFamily: 'Inter',
    fontSize: '25px',
    color: '#1e293b',
    fontWeight: '600',
    lineHeight: '1.25',
    marginTop: '22px',
    marginBottom: '10px',
  },
  h3: {
    fontFamily: 'Inter',
    fontSize: '20px',
    color: '#334155',
    fontWeight: '600',
    lineHeight: '1.3',
    marginTop: '18px',
    marginBottom: '8px',
  },
  quote: { fontFamily: 'Georgia', fontSize: '18px', color: '#475569', fontWeight: '400', lineHeight: '1.65' },
};

export const STYLE_PRESETS: Array<{ id: string; label: string; styles: DocumentStyles }> = [
  { id: 'modern', label: 'Modern Slate', styles: DEFAULT_DOCUMENT_STYLES },
  {
    id: 'editorial',
    label: 'Classic Editorial',
    styles: {
      normal: { fontFamily: 'Georgia', fontSize: '15px', color: '#1c1917', fontWeight: '400', lineHeight: '1.65' },
      h1: {
        fontFamily: 'Georgia',
        fontSize: '30px',
        color: '#1c1917',
        fontWeight: '700',
        lineHeight: '1.15',
        marginTop: '28px',
        marginBottom: '12px',
      },
      h2: {
        fontFamily: 'Georgia',
        fontSize: '22px',
        color: '#292524',
        fontWeight: '700',
        lineHeight: '1.2',
        marginTop: '22px',
        marginBottom: '8px',
      },
      h3: {
        fontFamily: 'Georgia',
        fontSize: '17px',
        color: '#44403c',
        fontWeight: '600',
        lineHeight: '1.3',
        marginTop: '16px',
        marginBottom: '6px',
      },
      quote: { fontFamily: 'Georgia', fontSize: '15px', color: '#57534e', fontWeight: '400', lineHeight: '1.7' },
    },
  },
  {
    id: 'executive',
    label: 'Executive Blue',
    styles: {
      normal: { fontFamily: 'Inter', fontSize: '14px', color: '#0f172a', fontWeight: '400', lineHeight: '1.5' },
      h1: {
        fontFamily: 'Inter',
        fontSize: '28px',
        color: '#1e3a8a',
        fontWeight: '700',
        lineHeight: '1.2',
        marginTop: '24px',
        marginBottom: '10px',
      },
      h2: {
        fontFamily: 'Inter',
        fontSize: '20px',
        color: '#1d4ed8',
        fontWeight: '600',
        lineHeight: '1.25',
        marginTop: '18px',
        marginBottom: '8px',
      },
      h3: {
        fontFamily: 'Inter',
        fontSize: '15px',
        color: '#334155',
        fontWeight: '700',
        lineHeight: '1.3',
        marginTop: '14px',
        marginBottom: '6px',
      },
      quote: { fontFamily: 'Inter', fontSize: '14px', color: '#1e40af', fontWeight: '400', lineHeight: '1.6' },
    },
  },
];

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  paperSize: 'letter',
  orientation: 'portrait',
  topMargin: 40,
  bottomMargin: 40,
  pageColor: '#ffffff',
  pageBorder: 'none',
  columns: 1,
  headerText: '',
  footerText: '',
  showPageNumbers: false,
  watermarkText: '',
  watermarkOpacity: 0.12,
  differentFirstPage: false,
  oddEvenHeaders: false,
  firstPageHeader: '',
  firstPageFooter: '',
  evenHeader: '',
  evenFooter: '',
  documentStyles: DEFAULT_DOCUMENT_STYLES,
  tabStops: [],
  hangingIndent: 0,
  citations: [],
  citationStyle: 'apa',
  footnotes: [],
  notePlacement: 'footnote',
  darkPageCanvas: false,
  pageIcon: '',
  coverPreset: '',
  coverUrl: '',
  docStatus: '',
  tags: [],
};

export const COVER_PRESETS: Array<{ id: string; label: string; css: string }> = [
  { id: '', label: 'None', css: '' },
  { id: 'indigo', label: 'Indigo Horizon', css: 'linear-gradient(135deg, #4f46e5 0%, #0ea5e9 100%)' },
  { id: 'sunset', label: 'Amber Dusk', css: 'linear-gradient(135deg, #f59e0b 0%, #ec4899 100%)' },
  { id: 'forest', label: 'Emerald Mist', css: 'linear-gradient(135deg, #059669 0%, #14b8a6 100%)' },
  { id: 'slate', label: 'Midnight Slate', css: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)' },
  { id: 'paper', label: 'Warm Sand', css: 'linear-gradient(135deg, #fde68a 0%, #fed7aa 50%, #fecdd3 100%)' },
];

export const PAGE_ICON_PRESETS = ['📄', '📝', '🚀', '💡', '📊', '🎯', '📌', '⚡', '📚', '🧠', '🎨', '✅', '🔥', '🗂️', '💻', '🌟'];

export function mergePageSettings(raw: Partial<PageSettings> | null | undefined): PageSettings {
  if (!raw) return DEFAULT_PAGE_SETTINGS;
  return {
    ...DEFAULT_PAGE_SETTINGS,
    ...raw,
    documentStyles: {
      normal: { ...DEFAULT_DOCUMENT_STYLES.normal, ...(raw.documentStyles?.normal ?? {}) },
      h1: { ...DEFAULT_DOCUMENT_STYLES.h1, ...(raw.documentStyles?.h1 ?? {}) },
      h2: { ...DEFAULT_DOCUMENT_STYLES.h2, ...(raw.documentStyles?.h2 ?? {}) },
      h3: { ...DEFAULT_DOCUMENT_STYLES.h3, ...(raw.documentStyles?.h3 ?? {}) },
      quote: { ...DEFAULT_DOCUMENT_STYLES.quote, ...(raw.documentStyles?.quote ?? {}) },
    },
    tabStops: Array.isArray(raw.tabStops) ? raw.tabStops : [],
    citations: Array.isArray(raw.citations) ? raw.citations : [],
    footnotes: Array.isArray(raw.footnotes) ? raw.footnotes : [],
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t): t is string => typeof t === 'string') : [],
  };
}

// Pixel dimensions at 96 DPI.
export const PAPER_DIMENSIONS: Record<PaperSize, { label: string; width: number; height: number; cssSize: string }> = {
  letter: { label: 'US Letter (8.5" × 11")', width: 816, height: 1056, cssSize: 'letter' },
  a4: { label: 'A4 (210 × 297 mm)', width: 794, height: 1123, cssSize: 'A4' },
  legal: { label: 'Legal (8.5" × 14")', width: 816, height: 1344, cssSize: 'legal' },
  a5: { label: 'A5 (148 × 210 mm)', width: 559, height: 794, cssSize: 'A5' },
};

export function getPageDimensions(settings: PageSettings): { width: number; height: number } {
  const base = PAPER_DIMENSIONS[settings.paperSize] ?? PAPER_DIMENSIONS.letter;
  if (settings.orientation === 'landscape') {
    return { width: base.height, height: base.width };
  }
  return { width: base.width, height: base.height };
}

export const WATERMARK_PRESETS = ['', 'DRAFT', 'CONFIDENTIAL', 'DO NOT COPY', 'SAMPLE', 'INTERNAL'];

export function formatCitationInline(item: CitationItem, style: CitationStyle, index: number): string {
  const authorShort = (item.author.split(',')[0] || item.author || 'Unknown').trim();
  if (style === 'mla') return `(${authorShort})`;
  if (style === 'chicago') return `[${index + 1}]`;
  return `(${authorShort}, ${item.year || 'n.d.'})`;
}

export function formatCitationFull(item: CitationItem, style: CitationStyle, index: number): string {
  const author = item.author || 'Unknown Author';
  const year = item.year || 'n.d.';
  const title = item.title || 'Untitled';
  const source = item.source || '';
  const url = item.url ? ` ${item.url}` : '';

  if (style === 'mla') {
    return `${author}. "${title}." ${source}${source ? ', ' : ''}${year}.${url}`;
  }
  if (style === 'chicago') {
    return `${index + 1}. ${author}. "${title}." ${source}${source ? ' ' : ''}(${year}).${url}`;
  }
  return `${author} (${year}). ${title}. ${source}${source ? '.' : ''}${url}`;
}

export const COVER_PAGES = [
  {
    id: 'executive',
    label: 'Executive Report',
    html: `
      <p style="text-align: right"><span style="color: #64748b; font-size: 12px">BASKEYS STUDIO</span></p>
      <p><br /></p>
      <p><br /></p>
      <h1 style="font-size: 36px"><span style="color: #1e293b">Document Title</span></h1>
      <p><span style="color: #4f46e5; font-size: 18px">Subtitle or brief summary of the report</span></p>
      <hr />
      <p><strong>Author:</strong> Your Name</p>
      <p><strong>Date:</strong> ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <p><strong>Version:</strong> 1.0</p>
      <div data-type="page-break"></div>
      <p></p>
    `,
  },
  {
    id: 'proposal',
    label: 'Minimal Proposal',
    html: `
      <p><br /></p>
      <p style="text-align: center"><span style="color: #4f46e5; font-size: 12px">PROJECT PROPOSAL</span></p>
      <h1 style="text-align: center; font-size: 34px">Project Name</h1>
      <p style="text-align: center"><span style="color: #475569">Prepared for Client Name</span></p>
      <p><br /></p>
      <p style="text-align: center">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <div data-type="page-break"></div>
      <p></p>
    `,
  },
  {
    id: 'academic',
    label: 'Academic Paper',
    html: `
      <p><br /></p>
      <p><br /></p>
      <h1 style="text-align: center; font-size: 28px">Title of the Paper</h1>
      <p style="text-align: center">Author Name</p>
      <p style="text-align: center">Department / Institution</p>
      <p style="text-align: center">Course / Advisor</p>
      <p style="text-align: center">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <div data-type="page-break"></div>
      <p></p>
    `,
  },
];
