import {
  AlignmentType,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import JSZip from 'jszip';

import type { PageSettings } from '@/types/page-settings';

import { decodeHtmlEntities } from './importers';

function mapAlignment(el: Element): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const style = el.getAttribute('style') ?? '';
  const match = style.match(/text-align\s*:\s*(left|center|right|justify)/i);
  const align = match?.[1]?.toLowerCase();
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  if (align === 'justify') return AlignmentType.BOTH;
  if (align === 'left') return AlignmentType.LEFT;
  return undefined;
}

function collectRuns(
  node: Node,
  inherited: { bold?: boolean; italics?: boolean; underline?: boolean; strike?: boolean; color?: string } = {},
): TextRun[] {
  const runs: TextRun[] = [];
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (text) {
      runs.push(
        new TextRun({
          text,
          bold: inherited.bold,
          italics: inherited.italics,
          underline: inherited.underline ? {} : undefined,
          strike: inherited.strike,
          color: inherited.color,
        }),
      );
    }
    return runs;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return runs;
  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') {
    runs.push(new TextRun({ break: 1 }));
    return runs;
  }

  // Skip deleted Track Changes spans on export.
  if (el.hasAttribute('data-track-delete')) return runs;

  const next = { ...inherited };
  if (tag === 'strong' || tag === 'b') next.bold = true;
  if (tag === 'em' || tag === 'i') next.italics = true;
  if (tag === 'u') next.underline = true;
  if (tag === 's' || tag === 'del' || tag === 'strike') next.strike = true;

  const style = el.getAttribute('style') ?? '';
  const colorMatch = style.match(/(?:^|;|\s)color\s*:\s*#([0-9a-f]{6})/i);
  if (colorMatch) next.color = colorMatch[1].toUpperCase();

  for (const child of Array.from(el.childNodes)) {
    runs.push(...collectRuns(child, next));
  }
  return runs;
}

function pxToTwips(px: number): number {
  return Math.round(px * 15);
}

/**
 * Exports editor HTML into a real Microsoft Word (.docx) Blob.
 */
export async function exportHtmlToDocx(
  html: string,
  title: string,
  options: { leftMargin?: number; rightMargin?: number; pageSettings?: PageSettings } = {},
): Promise<Blob> {
  const parser = new DOMParser();
  const docDom = parser.parseFromString(html || '<p></p>', 'text/html');
  const children: Array<Paragraph | Table> = [];

  const headingMap: Record<string, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
    h1: HeadingLevel.HEADING_1,
    h2: HeadingLevel.HEADING_2,
    h3: HeadingLevel.HEADING_3,
    h4: HeadingLevel.HEADING_4,
    h5: HeadingLevel.HEADING_5,
    h6: HeadingLevel.HEADING_6,
  };

  const processNode = (el: Element) => {
    const tag = el.tagName.toLowerCase();

    if (tag === 'div' && (el.getAttribute('data-type') === 'page-break' || el.getAttribute('data-type') === 'section-break')) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
      return;
    }

    if (headingMap[tag]) {
      children.push(
        new Paragraph({
          heading: headingMap[tag],
          alignment: mapAlignment(el),
          children: collectRuns(el),
        }),
      );
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li'));
      items.forEach((li, idx) => {
        const prefix = tag === 'ol' ? `${idx + 1}. ` : '• ';
        children.push(
          new Paragraph({
            indent: { left: 720 },
            children: [new TextRun(prefix), ...collectRuns(li)],
          }),
        );
      });
      return;
    }

    if (tag === 'blockquote') {
      children.push(
        new Paragraph({
          indent: { left: 720 },
          children: collectRuns(el, { italics: true, color: '475569' }),
        }),
      );
      return;
    }

    if (tag === 'pre') {
      const lines = (el.textContent ?? '').split('\n');
      for (const line of lines) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: line, font: 'Courier New', size: 20 })],
          }),
        );
      }
      return;
    }

    if (tag === 'table') {
      const trs = Array.from(el.querySelectorAll('tr'));
      if (trs.length === 0) return;
      const rows = trs.map(
        (tr) =>
          new TableRow({
            children: Array.from(tr.querySelectorAll('th, td')).map(
              (cell) =>
                new TableCell({
                  children: [new Paragraph({ children: collectRuns(cell, cell.tagName.toLowerCase() === 'th' ? { bold: true } : {}) })],
                }),
            ),
          }),
      );
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows,
        }),
      );
      return;
    }

    if (tag === 'hr') {
      children.push(new Paragraph({ children: [new TextRun('────────────────────────────────────────')] }));
      return;
    }

    const runs = collectRuns(el);
    children.push(new Paragraph({ alignment: mapAlignment(el), children: runs }));
  };

  for (const node of Array.from(docDom.body.children)) {
    processNode(node);
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: '' }));
  }

  const ps = options.pageSettings;
  const headerChildren = ps?.headerText
    ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: ps.headerText, size: 18, color: '64748B' })] })]
    : undefined;
  const footerRuns: TextRun[] = [];
  if (ps?.footerText) footerRuns.push(new TextRun({ text: `${ps.footerText}  `, size: 18, color: '64748B' }));
  if (ps?.showPageNumbers) {
    footerRuns.push(new TextRun({ text: 'Page ', size: 18, color: '64748B' }));
    footerRuns.push(new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '64748B' }));
    footerRuns.push(new TextRun({ text: ' of ', size: 18, color: '64748B' }));
    footerRuns.push(new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: '64748B' }));
  }

  const wordDoc = new Document({
    title,
    creator: 'Slate by BASKEYS Studio',
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: ps?.orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: {
              top: pxToTwips(ps?.topMargin ?? 40),
              bottom: pxToTwips(ps?.bottomMargin ?? 40),
              left: pxToTwips(options.leftMargin ?? 56),
              right: pxToTwips(options.rightMargin ?? 56),
            },
          },
        },
        headers: headerChildren ? { default: new Header({ children: headerChildren }) } : undefined,
        footers:
          footerRuns.length > 0
            ? { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: footerRuns })] }) }
            : undefined,
        children,
      },
    ],
  });

  return Packer.toBlob(wordDoc);
}

/**
 * Imports a .docx File into clean HTML using mammoth (browser-safe).
 */
export async function importDocxFile(file: File): Promise<{ title: string; html: string; warnings: string[] }> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const title = file.name.replace(/\.docx$/i, '').trim() || 'Imported Word Document';
  return {
    title,
    html: result.value || '<p></p>',
    warnings: result.messages.map((m) => m.message).slice(0, 3),
  };
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Exports HTML into a standards-compliant OpenDocument Text (.odt) archive.
 */
export async function exportHtmlToOdt(html: string, title: string): Promise<Blob> {
  const plainBlocks = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h[1-6]|li|div|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .split('\n')
    .map((line) => decodeHtmlEntities(line).trimEnd());

  const bodyXml = plainBlocks.map((line) => `<text:p text:style-name="Standard">${escapeXml(line)}</text:p>`).join('\n');

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2">
  <office:body>
    <office:text>
      ${bodyXml}
    </office:text>
  </office:body>
</office:document-content>`;

  const metaXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.2">
  <office:meta><dc:title>${escapeXml(title)}</dc:title><dc:creator>Slate by BASKEYS Studio</dc:creator></office:meta>
</office:document-meta>`;

  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

  const zip = new JSZip();
  zip.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' });
  zip.file('content.xml', contentXml);
  zip.file('meta.xml', metaXml);
  zip.file('META-INF/manifest.xml', manifestXml);

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.oasis.opendocument.text' });
}
