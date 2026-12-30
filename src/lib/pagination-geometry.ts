import { type PageOrientation, type PageSettings, type PaperSize } from '@/types/page-settings';

export const DEFAULT_PAGE_GAP_PX = 24;
export const HEADER_RESERVE_PX = 28;
export const FOOTER_RESERVE_PX = 28;
export const MIN_USABLE_CONTENT_HEIGHT_PX = 120;

export interface PaperDimension {
  label: string;
  width: number;
  height: number;
  cssSize: string;
}

/** Canonical unscaled 96 DPI pixel dimensions (Portrait). */
export const CANONICAL_PAPER_DIMENSIONS: Record<PaperSize, PaperDimension> = {
  a4: { label: 'A4 (210 × 297 mm)', width: 794, height: 1123, cssSize: 'A4' },
  letter: { label: 'US Letter (8.5" × 11")', width: 816, height: 1056, cssSize: 'letter' },
  legal: { label: 'Legal (8.5" × 14")', width: 816, height: 1344, cssSize: 'legal' },
  a5: { label: 'A5 (148 × 210 mm)', width: 559, height: 794, cssSize: 'A5' },
};

export function getCanonicalPaperSize(paperSize: PaperSize, orientation: PageOrientation): { width: number; height: number } {
  const base = CANONICAL_PAPER_DIMENSIONS[paperSize] ?? CANONICAL_PAPER_DIMENSIONS.a4;
  return orientation === 'landscape' ? { width: base.height, height: base.width } : { width: base.width, height: base.height };
}

export interface PageGeometry {
  pageWidthPx: number;
  pageHeightPx: number;
  rawMarginTopPx: number;
  rawMarginBottomPx: number;
  marginTopPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  marginRightPx: number;
  pageGapPx: number;
  stridePx: number;
  usableContentHeight: number;
  interPageSpacerHeight: number;
  scale: number;
  pageContentTop: (pageIndex: number) => number;
  pageContentBottom: (pageIndex: number) => number;
  pageSheetTop: (pageIndex: number) => number;
  totalCanvasHeight: (totalPages: number) => number;
}

/**
 * Single source of truth for unscaled 96 DPI page metrics shared by the editor canvas,
 * ProseMirror pagination plugin, X/Y rulers, header/footer overlays, and status bar.
 */
export function computePageGeometry(
  pageSettings: Pick<
    PageSettings,
    | 'paperSize'
    | 'orientation'
    | 'topMargin'
    | 'bottomMargin'
    | 'headerText'
    | 'firstPageHeader'
    | 'evenHeader'
    | 'footerText'
    | 'firstPageFooter'
    | 'showPageNumbers'
  >,
  leftMarginPx: number,
  rightMarginPx: number,
  zoomPercent: number,
  pageGapPx = DEFAULT_PAGE_GAP_PX,
): PageGeometry {
  const { width: pageWidthPx, height: pageHeightPx } = getCanonicalPaperSize(pageSettings.paperSize, pageSettings.orientation);

  const hasHeader = Boolean(pageSettings.headerText || pageSettings.firstPageHeader || pageSettings.evenHeader);
  const hasFooter = Boolean(pageSettings.footerText || pageSettings.firstPageFooter || pageSettings.showPageNumbers);

  const rawMarginTopPx = Math.max(0, pageSettings.topMargin || 0);
  const rawMarginBottomPx = Math.max(0, pageSettings.bottomMargin || 0);
  let marginTopPx = hasHeader ? rawMarginTopPx + HEADER_RESERVE_PX : rawMarginTopPx;
  let marginBottomPx = hasFooter ? rawMarginBottomPx + FOOTER_RESERVE_PX : rawMarginBottomPx;

  // Guard extreme margins so usableContentHeight can never collapse <= 0.
  const maxCombinedMargins = Math.max(0, pageHeightPx - MIN_USABLE_CONTENT_HEIGHT_PX);
  if (marginTopPx + marginBottomPx > maxCombinedMargins) {
    const ratio = maxCombinedMargins / (marginTopPx + marginBottomPx);
    marginTopPx = Math.floor(marginTopPx * ratio);
    marginBottomPx = Math.floor(marginBottomPx * ratio);
  }

  const usableContentHeight = Math.max(MIN_USABLE_CONTENT_HEIGHT_PX, pageHeightPx - marginTopPx - marginBottomPx);
  const interPageSpacerHeight = marginBottomPx + pageGapPx + marginTopPx;
  const stridePx = pageHeightPx + pageGapPx;
  const scale = Math.max(0.25, (zoomPercent || 100) / 100);

  return {
    pageWidthPx,
    pageHeightPx,
    rawMarginTopPx,
    rawMarginBottomPx,
    marginTopPx,
    marginBottomPx,
    marginLeftPx: Math.max(0, leftMarginPx),
    marginRightPx: Math.max(0, rightMarginPx),
    pageGapPx,
    stridePx,
    usableContentHeight,
    interPageSpacerHeight,
    scale,
    pageContentTop: (pageIndex: number) => pageIndex * stridePx + marginTopPx,
    pageContentBottom: (pageIndex: number) => pageIndex * stridePx + (pageHeightPx - marginBottomPx),
    pageSheetTop: (pageIndex: number) => pageIndex * stridePx,
    totalCanvasHeight: (totalPages: number) => {
      const n = Math.max(1, totalPages);
      return n * pageHeightPx + (n - 1) * pageGapPx;
    },
  };
}

/** Converts a viewport Y delta into unscaled 96 DPI document coordinates. */
export function toUnscaledY(viewportY: number, rootViewportTop: number, scale: number): number {
  return (viewportY - rootViewportTop) / Math.max(0.25, scale);
}
