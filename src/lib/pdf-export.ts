import { type DocumentStyles, type PageOrientation, type PaperSize } from '@/types/page-settings';

export interface PdfExportOptions {
  fileName: string;
  paperSize: PaperSize;
  orientation: PageOrientation;
  marginPreset: 'normal' | 'narrow' | 'wide' | 'custom';
  marginTopPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  marginRightPx: number;
  scale: number; // 50 - 125
  includeHeader: boolean;
  includeFooter: boolean;
  includePageNumbers: boolean;
  includeBackgrounds: boolean;
  includeWatermark: boolean;
  includeFootnotes: boolean;
  headerText: string;
  footerText: string;
  watermarkText: string;
  watermarkOpacity: number;
  footnotes: Array<{ id: string; text: string }>;
  documentStyles?: DocumentStyles;
}

const CSS_PAGE_SIZE: Record<PaperSize, string> = {
  letter: 'letter',
  a4: 'A4',
  legal: 'legal',
  a5: 'A5',
};

function pxToIn(px: number): string {
  return `${(px / 96).toFixed(2)}in`;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Exports ONLY the document content as a clean, customizable PDF via an isolated print iframe.
 * Avoids flexbox, fixed toolbars, backdrop-filter, and CSS zoom clipping from the main app shell.
 */
export function exportDocumentToPdf(html: string, options: PdfExportOptions): void {
  const prevTitle = document.title;
  const cleanName = options.fileName.replace(/\.pdf$/i, '').trim() || 'document';
  document.title = cleanName;

  const existing = document.getElementById('slate-pdf-export-frame');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'slate-pdf-export-frame';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!iframeDoc || !iframe.contentWindow) {
    document.title = prevTitle;
    window.print();
    return;
  }

  const pageSize = CSS_PAGE_SIZE[options.paperSize] || 'A4';
  const topIn = pxToIn(options.marginTopPx);
  const bottomIn = pxToIn(options.marginBottomPx);
  const leftIn = pxToIn(options.marginLeftPx);
  const rightIn = pxToIn(options.marginRightPx);
  const zoomPct = Math.max(50, Math.min(125, options.scale)) / 100;

  const footnotesHtml =
    options.includeFootnotes && options.footnotes.length > 0
      ? `<section class="pdf-footnotes"><hr /><h3>Footnotes</h3><ol>${options.footnotes
          .map((n, i) => `<li><strong>[${i + 1}]</strong> ${escapeHtml(n.text)}</li>`)
          .join('')}</ol></section>`
      : '';

  const watermarkCss =
    options.includeWatermark && options.watermarkText.trim()
      ? `.pdf-watermark {
          position: fixed;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          z-index: 0;
        }
        .pdf-watermark span {
          transform: rotate(-45deg);
          font-size: 68pt;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: rgba(15, 23, 42, ${Math.max(0.04, Math.min(0.35, options.watermarkOpacity))});
          white-space: nowrap;
        }`
      : '';

  const headerRule =
    options.includeHeader && options.headerText.trim()
      ? `@top-center { content: "${options.headerText.replace(/"/g, '\\"')}"; font-size: 9pt; color: #64748b; }`
      : '';
  const footerLeft =
    options.includeFooter && options.footerText.trim()
      ? `@bottom-left { content: "${options.footerText.replace(/"/g, '\\"')}"; font-size: 9pt; color: #64748b; }`
      : '';
  const footerRight = options.includePageNumbers
    ? `@bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9pt; color: #64748b; }`
    : '';

  const ds = options.documentStyles;
  const docStylesCss = ds
    ? `
      .pdf-content p { font-family: "${ds.normal.fontFamily}", sans-serif; font-size: ${ds.normal.fontSize}; line-height: ${ds.normal.lineHeight}; }
      .pdf-content h1 { font-family: "${ds.h1.fontFamily}", sans-serif; font-size: ${ds.h1.fontSize}; color: ${ds.h1.color}; font-weight: ${ds.h1.fontWeight}; line-height: ${ds.h1.lineHeight}; }
      .pdf-content h2 { font-family: "${ds.h2.fontFamily}", sans-serif; font-size: ${ds.h2.fontSize}; color: ${ds.h2.color}; font-weight: ${ds.h2.fontWeight}; line-height: ${ds.h2.lineHeight}; }
      .pdf-content h3 { font-family: "${ds.h3.fontFamily}", sans-serif; font-size: ${ds.h3.fontSize}; color: ${ds.h3.color}; font-weight: ${ds.h3.fontWeight}; line-height: ${ds.h3.lineHeight}; }
      .pdf-content blockquote { font-family: "${ds.quote.fontFamily}", serif; font-size: ${ds.quote.fontSize}; color: ${ds.quote.color}; line-height: ${ds.quote.lineHeight}; }
    `
    : '';

  const docHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(cleanName)}</title>
  <style>
    @page {
      size: ${pageSize} ${options.orientation};
      margin: ${topIn} ${rightIn} ${bottomIn} ${leftIn};
      ${headerRule}
      ${footerLeft}
      ${footerRight}
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: ${options.includeBackgrounds ? 'exact' : 'economy'};
      print-color-adjust: ${options.includeBackgrounds ? 'exact' : 'economy'};
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111111;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: ${Math.round(13.5 * zoomPct * 10) / 10}pt;
      line-height: 1.6;
    }

    ${watermarkCss}

    .pdf-content {
      position: relative;
      z-index: 1;
      width: 100%;
    }

    p { margin: 0; min-height: 1.6em; }
    ${docStylesCss}
    h1, h2, h3, h4, h5, h6 {
      line-height: 1.2;
      margin: 1.1em 0 0.45em 0;
      break-after: avoid;
      page-break-after: avoid;
    }
    h1 { font-size: 1.9em; }
    h2 { font-size: 1.45em; }
    h3 { font-size: 1.2em; }
    h4 { font-size: 1.05em; }

    ul, ol { margin: 0.5em 0 0.8em 0; padding-left: 1.5em; }
    li { margin: 0.2em 0; }
    ul[data-type="taskList"] { list-style: none; padding-left: 0.25em; }

    blockquote {
      border-left: 3px solid #94a3b8;
      margin: 0.9em 0;
      padding: 0.2em 0 0.2em 1em;
      color: #475569;
      font-style: italic;
    }

    pre {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px 12px;
      overflow-x: hidden;
      white-space: pre-wrap;
      word-break: break-word;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.88em;
      break-inside: avoid;
    }

    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.9em;
    }
    :not(pre) > code {
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      padding: 0.08em 0.3em;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1em 0;
      table-layout: fixed;
      break-inside: auto;
    }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    td, th {
      border: 1px solid #1e293b;
      padding: 6px 8px;
      vertical-align: top;
      word-wrap: break-word;
    }
    th { background: #e2e8f0; font-weight: 600; text-align: left; }
    table[data-table-theme="striped"] tr:nth-child(even) td { background: #f8fafc; }
    table[data-table-theme="striped"] th { background: #1e293b; color: #ffffff; }
    table[data-table-theme="minimal"] td,
    table[data-table-theme="minimal"] th { border: none; border-bottom: 1px solid #cbd5e1; background: transparent; }
    table[data-table-theme="accent"] th { background: #7272ab; color: #ffffff; border-color: #5b5b92; }
    table[data-table-theme="accent"] td { border-color: #d6d6ec; }
    table[data-table-theme="gridless"] td,
    table[data-table-theme="gridless"] th { border: none; background: transparent; }

    img { max-width: 100%; height: auto; break-inside: avoid; }
    a { color: #1d4ed8; text-decoration: underline; }
    hr { border: none; border-top: 1px solid #cbd5e1; margin: 1.2em 0; }

    .page-break, [data-type="page-break"], .section-break, [data-type="section-break"] {
      display: block;
      height: 0;
      margin: 0;
      padding: 0;
      border: none;
      break-after: page;
      page-break-after: always;
    }
    .page-break:last-child, [data-type="page-break"]:last-child {
      break-after: auto;
      page-break-after: auto;
    }
    .page-break::after, .section-break::after { display: none; }

    .notion-callout {
      display: flex;
      gap: 0.65rem;
      border-radius: 6px;
      padding: 0.75rem 1rem;
      margin: 0.85em 0;
      break-inside: avoid;
      border: 1px solid #cbd5e1;
    }
    .notion-column-group {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
      gap: 1rem;
      margin: 0.85em 0;
    }
    .track-delete { display: none !important; }
    .track-insert { background: transparent !important; color: inherit !important; text-decoration: none !important; }

    .pdf-footnotes { margin-top: 2em; font-size: 0.85em; color: #334155; }
    .pdf-footnotes h3 { font-size: 1em; margin: 0.5em 0; }
    .pdf-footnotes ol { padding-left: 1.2em; }

    ${!options.includeBackgrounds ? 'mark, [style*="background-color"], th { background: transparent !important; color: #111111 !important; }' : ''}
  </style>
</head>
<body>
  ${options.includeWatermark && options.watermarkText.trim() ? `<div class="pdf-watermark"><span>${escapeHtml(options.watermarkText)}</span></div>` : ''}
  <div class="pdf-content">${html || '<p></p>'}${footnotesHtml}</div>
</body>
</html>`;

  iframeDoc.open();
  iframeDoc.write(docHtml);
  iframeDoc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        document.title = prevTitle;
        iframe.remove();
      }, 1500);
    }
  };

  // Wait briefly for embedded images to finish decoding so none are blank in the PDF.
  const imgs = Array.from(iframeDoc.images);
  if (imgs.length === 0) {
    setTimeout(triggerPrint, 80);
  } else {
    let settled = 0;
    const done = () => {
      settled += 1;
      if (settled >= imgs.length) triggerPrint();
    };
    const fallback = setTimeout(triggerPrint, 1200);
    for (const img of imgs) {
      if (img.complete) {
        done();
      } else {
        img.addEventListener('load', () => {
          if (settled + 1 >= imgs.length) clearTimeout(fallback);
          done();
        });
        img.addEventListener('error', () => {
          if (settled + 1 >= imgs.length) clearTimeout(fallback);
          done();
        });
      }
    }
  }
}
