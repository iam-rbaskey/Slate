export type PaperSize = 'letter' | 'a4' | 'legal' | 'a5';
export type PageOrientation = 'portrait' | 'landscape';
export type PageBorderStyle = 'none' | 'thin' | 'double' | 'accent';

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
}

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
};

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
