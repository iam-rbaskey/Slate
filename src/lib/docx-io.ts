import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  HeightRule,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import JSZip from 'jszip';

import { PAPER_DIMENSIONS, type PageSettings } from '@/types/page-settings';

import { decodeHtmlEntities } from './importers';

type RunStyle = {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  superScript?: boolean;
  subScript?: boolean;
  color?: string;
  fill?: string;
  font?: string;
  size?: number; // half-points (e.g. 24 = 12pt)
};

/** Converts CSS hex (#RGB, #RRGGBB) or rgb(r, g, b) / rgba(...) to uppercase 6-char hex without '#'. */
function parseColorToHex(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const h = hexMatch[1];
    const full =
      h.length === 3
        ? h
            .split('')
            .map((c) => c + c)
            .join('')
        : h;
    return full.toUpperCase();
  }
  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    const toHex = (n: string) =>
      Math.max(0, Math.min(255, Number.parseInt(n, 10)))
        .toString(16)
        .padStart(2, '0');
    return `${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`.toUpperCase();
  }
  return undefined;
}

function getInlineStyleValue(el: Element, prop: string): string | undefined {
  const style = el.getAttribute('style') ?? '';
  const regex = new RegExp(`(?:^|;|\\s)${prop}\\s*:\\s*([^;]+)`, 'i');
  return style.match(regex)?.[1]?.trim();
}

function mapAlignment(el: Element): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const align = getInlineStyleValue(el, 'text-align')?.toLowerCase();
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  if (align === 'justify') return AlignmentType.BOTH;
  if (align === 'left') return AlignmentType.LEFT;
  return undefined;
}

function mapVerticalAlign(raw: string | undefined): 'top' | 'center' | 'bottom' | undefined {
  if (raw === 'middle' || raw === 'center') return 'center';
  if (raw === 'bottom') return 'bottom';
  if (raw === 'top') return 'top';
  return undefined;
}

function mapBorderStyle(raw: string | null | undefined): (typeof BorderStyle)[keyof typeof BorderStyle] {
  if (raw === 'dashed') return BorderStyle.DASHED;
  if (raw === 'dotted') return BorderStyle.DOTTED;
  if (raw === 'double') return BorderStyle.DOUBLE;
  if (raw === 'none' || raw === '0') return BorderStyle.NONE;
  return BorderStyle.SINGLE;
}

function pxToTwips(px: number): number {
  return Math.round(px * 15);
}

function cssFontSizeToHalfPoints(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const ptMatch = raw.match(/([\d.]+)\s*pt/i);
  if (ptMatch) return Math.round(Number.parseFloat(ptMatch[1]) * 2);
  const pxMatch = raw.match(/([\d.]+)\s*px/i);
  if (pxMatch) return Math.round(Number.parseFloat(pxMatch[1]) * 0.75 * 2);
  return undefined;
}

function cssLineHeightToDocx(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const num = Number.parseFloat(raw);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  // In Word OOXML, 240 = single spacing (1.0x).
  return Math.round(num * 240);
}

function makeTextRun(text: string, style: RunStyle): TextRun {
  return new TextRun({
    text,
    bold: style.bold,
    italics: style.italics,
    underline: style.underline ? {} : undefined,
    strike: style.strike,
    superScript: style.superScript,
    subScript: style.subScript,
    color: style.color,
    shading: style.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: style.fill } : undefined,
    font: style.font,
    size: style.size,
  });
}

function collectParagraphChildren(node: Node, inherited: RunStyle = {}): Array<TextRun | ExternalHyperlink> {
  const out: Array<TextRun | ExternalHyperlink> = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (text) out.push(makeTextRun(text, inherited));
    return out;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return out;
  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') {
    out.push(new TextRun({ break: 1 }));
    return out;
  }
  if (el.hasAttribute('data-track-delete')) return out;

  const next: RunStyle = { ...inherited };
  if (tag === 'strong' || tag === 'b') next.bold = true;
  if (tag === 'em' || tag === 'i') next.italics = true;
  if (tag === 'u') next.underline = true;
  if (tag === 's' || tag === 'del' || tag === 'strike') next.strike = true;
  if (tag === 'sup') next.superScript = true;
  if (tag === 'sub') next.subScript = true;
  if (tag === 'mark') next.fill = parseColorToHex(el.getAttribute('data-color') ?? getInlineStyleValue(el, 'background-color')) ?? 'FEF08A';
  if (tag === 'code') {
    next.font = 'Courier New';
    next.fill = next.fill ?? 'F1F5F9';
    next.size = next.size ?? 20;
  }

  const fg = parseColorToHex(getInlineStyleValue(el, 'color'));
  if (fg) next.color = fg;
  const bg = parseColorToHex(getInlineStyleValue(el, 'background-color'));
  if (bg && tag !== 'mark') next.fill = bg;
  const fontRaw = getInlineStyleValue(el, 'font-family');
  if (fontRaw) next.font = fontRaw.split(',')[0].replace(/['"]/g, '').trim();
  const sizeHp = cssFontSizeToHalfPoints(getInlineStyleValue(el, 'font-size'));
  if (sizeHp) next.size = sizeHp;

  if (tag === 'a') {
    const href = el.getAttribute('href') ?? '';
    const linkChildren = Array.from(el.childNodes).flatMap((child) =>
      collectParagraphChildren(child, { ...next, color: next.color ?? '1D4ED8', underline: true }),
    );
    const textRuns = linkChildren.filter((c): c is TextRun => c instanceof TextRun);
    if (href && /^https?:|^mailto:/i.test(href) && textRuns.length > 0) {
      out.push(new ExternalHyperlink({ link: href, children: textRuns }));
      return out;
    }
    out.push(...linkChildren);
    return out;
  }

  for (const child of Array.from(el.childNodes)) {
    out.push(...collectParagraphChildren(child, next));
  }
  return out;
}

async function fetchImageData(src: string): Promise<{ data: Uint8Array; type: 'png' | 'jpg' | 'gif' } | null> {
  try {
    let buffer: ArrayBuffer;
    let mime = '';
    if (src.startsWith('data:image/')) {
      const mimeMatch = src.match(/^data:(image\/[a-z+]+);base64,/i);
      mime = mimeMatch?.[1] ?? 'image/png';
      const base64 = src.split(',')[1] ?? '';
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      buffer = bytes.buffer;
    } else if (/^https?:\/\//i.test(src) || src.startsWith('/')) {
      const res = await fetch(src);
      if (!res.ok) return null;
      mime = res.headers.get('content-type') ?? '';
      buffer = await res.arrayBuffer();
    } else {
      return null;
    }
    const type: 'png' | 'jpg' | 'gif' = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : mime.includes('gif') ? 'gif' : 'png';
    return { data: new Uint8Array(buffer), type };
  } catch {
    return null;
  }
}

/**
 * Exports editor HTML into a high-fidelity Microsoft Word (.docx) Blob compatible with Word & Google Docs.
 */
export async function exportHtmlToDocx(
  html: string,
  title: string,
  options: { leftMargin?: number; rightMargin?: number; pageSettings?: PageSettings } = {},
): Promise<Blob> {
  const parser = new DOMParser();
  const docDom = parser.parseFromString(html || '<p></p>', 'text/html');
  const children: Array<Paragraph | Table> = [];
  const ps = options.pageSettings;
  const defaultFont = ps?.documentStyles?.normal?.fontFamily || 'Inter';
  const defaultSize = cssFontSizeToHalfPoints(ps?.documentStyles?.normal?.fontSize) ?? 27;
  const defaultLineSpacing = cssLineHeightToDocx(ps?.documentStyles?.normal?.lineHeight) ?? 384;
  let pendingPageBreak = false;

  const headingMap: Record<string, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
    h1: HeadingLevel.HEADING_1,
    h2: HeadingLevel.HEADING_2,
    h3: HeadingLevel.HEADING_3,
    h4: HeadingLevel.HEADING_4,
    h5: HeadingLevel.HEADING_5,
    h6: HeadingLevel.HEADING_6,
  };

  const buildListParagraphs = (listEl: Element, level = 0, ordered = false): Paragraph[] => {
    const out: Paragraph[] = [];
    const isTask = listEl.getAttribute('data-type') === 'taskList';
    const items = Array.from(listEl.querySelectorAll(':scope > li'));

    items.forEach((li, idx) => {
      const checked = li.getAttribute('data-checked') === 'true';
      const clone = li.cloneNode(true) as Element;
      const nestedLists = Array.from(clone.querySelectorAll(':scope > ul, :scope > ol'));
      nestedLists.forEach((n) => n.remove());

      const runs = collectParagraphChildren(clone);
      if (isTask) {
        out.push(
          new Paragraph({
            indent: { left: 360 * (level + 1) },
            spacing: { after: 60 },
            children: [new TextRun({ text: checked ? '☑  ' : '☐  ', font: 'Segoe UI Symbol' }), ...runs],
          }),
        );
      } else if (ordered) {
        out.push(
          new Paragraph({
            numbering: { reference: 'slate-ordered', level },
            spacing: { after: 60 },
            children: runs.length > 0 ? runs : [new TextRun(`${idx + 1}. `)],
          }),
        );
      } else {
        out.push(
          new Paragraph({
            bullet: { level: Math.min(level, 4) },
            spacing: { after: 60 },
            children: runs,
          }),
        );
      }

      for (const nested of Array.from(li.querySelectorAll(':scope > ul, :scope > ol'))) {
        out.push(...buildListParagraphs(nested, level + 1, nested.tagName.toLowerCase() === 'ol'));
      }
    });
    return out;
  };

  const buildTableNode = (tableEl: Element): Table | null => {
    const theme = tableEl.getAttribute('data-table-theme') ?? 'default';
    const trs = Array.from(tableEl.querySelectorAll('tr'));
    if (trs.length === 0) return null;

    const widthAttr = tableEl.getAttribute('data-table-width') ?? '100%';
    const widthPct = Number.parseInt(widthAttr, 10) || 100;

    const rows = trs.map((tr, rIdx) => {
      const rowHeightAttr = Number.parseFloat(tr.getAttribute('data-row-height') ?? getInlineStyleValue(tr, 'height') ?? '');
      const cells = Array.from(tr.querySelectorAll(':scope > th, :scope > td')).map((cell) => {
        const isHeader = cell.tagName.toLowerCase() === 'th';
        const colSpan = Number.parseInt(cell.getAttribute('colspan') ?? '1', 10) || 1;
        const rowSpan = Number.parseInt(cell.getAttribute('rowspan') ?? '1', 10) || 1;

        let fillHex = parseColorToHex(getInlineStyleValue(cell, 'background-color'));
        if (!fillHex && isHeader) {
          fillHex =
            theme === 'accent'
              ? '7272AB'
              : theme === 'striped'
                ? '1E293B'
                : theme === 'minimal' || theme === 'gridless'
                  ? undefined
                  : 'E2E8F0';
        } else if (!fillHex && theme === 'striped' && rIdx % 2 === 1) {
          fillHex = 'F8FAFC';
        }

        const headerTextColor = isHeader && (theme === 'accent' || theme === 'striped') ? 'FFFFFF' : undefined;
        const bWidthRaw = cell.getAttribute('data-border-width');
        const bStyleRaw = cell.getAttribute('data-border-style');
        const bColorHex =
          parseColorToHex(cell.getAttribute('data-border-color')) ??
          (theme === 'accent' ? '7272AB' : theme === 'minimal' ? 'CBD5E1' : '1E293B');

        const borderSizeEighthPt = bWidthRaw === '0' ? 0 : Math.max(4, (Number.parseInt(bWidthRaw ?? '1', 10) || 1) * 4);
        const borderStyle =
          bWidthRaw === '0' || bStyleRaw === 'none' || theme === 'gridless' ? BorderStyle.NONE : mapBorderStyle(bStyleRaw);
        const sideBorder = { style: borderStyle, size: borderSizeEighthPt, color: bColorHex };

        const borders =
          theme === 'minimal'
            ? {
                top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                bottom: sideBorder,
              }
            : { top: sideBorder, bottom: sideBorder, left: sideBorder, right: sideBorder };

        const padAttr = cell.getAttribute('data-cell-padding') ?? '';
        const padParts = padAttr.split(/\s+/).map((p) => Number.parseFloat(p) || 6);
        const padY = pxToTwips(padParts[0] ?? 6);
        const padX = pxToTwips(padParts[1] ?? padParts[0] ?? 8);

        const blockChildren = Array.from(cell.children).filter((c) =>
          ['p', 'h1', 'h2', 'h3', 'ul', 'ol'].includes(c.tagName.toLowerCase()),
        );
        const cellParagraphs: Paragraph[] =
          blockChildren.length > 0
            ? blockChildren.flatMap((child) => {
                if (child.tagName.toLowerCase() === 'ul' || child.tagName.toLowerCase() === 'ol') {
                  return buildListParagraphs(child, 0, child.tagName.toLowerCase() === 'ol');
                }
                return [
                  new Paragraph({
                    alignment: mapAlignment(child),
                    spacing: { after: 40 },
                    children: collectParagraphChildren(child, { bold: isHeader || undefined, color: headerTextColor }),
                  }),
                ];
              })
            : [
                new Paragraph({
                  alignment: mapAlignment(cell),
                  children: collectParagraphChildren(cell, { bold: isHeader || undefined, color: headerTextColor }),
                }),
              ];

        return new TableCell({
          columnSpan: colSpan > 1 ? colSpan : undefined,
          rowSpan: rowSpan > 1 ? rowSpan : undefined,
          verticalAlign: mapVerticalAlign(getInlineStyleValue(cell, 'vertical-align')),
          shading: fillHex ? { type: ShadingType.CLEAR, color: 'auto', fill: fillHex } : undefined,
          borders,
          margins: { top: padY, bottom: padY, left: padX, right: padX },
          children: cellParagraphs,
        });
      });

      const isHeaderRow = Array.from(tr.children).every((c) => c.tagName.toLowerCase() === 'th');
      return new TableRow({
        tableHeader: isHeaderRow || undefined,
        height:
          Number.isFinite(rowHeightAttr) && rowHeightAttr > 20 ? { value: pxToTwips(rowHeightAttr), rule: HeightRule.ATLEAST } : undefined,
        children: cells,
      });
    });

    return new Table({
      width: { size: Math.max(20, Math.min(100, widthPct)), type: WidthType.PERCENTAGE },
      rows,
    });
  };

  const processNode = async (el: Element): Promise<void> => {
    const tag = el.tagName.toLowerCase();

    if (tag === 'div' && (el.getAttribute('data-type') === 'page-break' || el.getAttribute('data-type') === 'section-break')) {
      pendingPageBreak = true;
      return;
    }

    if (tag === 'img') {
      const src = el.getAttribute('src') ?? '';
      const img = await fetchImageData(src);
      if (img) {
        const w = Math.min(600, Number.parseInt(el.getAttribute('width') ?? '420', 10) || 420);
        const h = Math.round(w * 0.65);
        children.push(
          new Paragraph({
            alignment: mapAlignment(el),
            children: [new ImageRun({ data: img.data, type: img.type, transformation: { width: w, height: h } })],
          }),
        );
      }
      return;
    }

    if (headingMap[tag]) {
      children.push(
        new Paragraph({
          heading: headingMap[tag],
          alignment: mapAlignment(el),
          spacing: { before: 240, after: 100 },
          children: collectParagraphChildren(el),
        }),
      );
      return;
    }

    if (tag === 'ul' || tag === 'ol') {
      children.push(...buildListParagraphs(el, 0, tag === 'ol'));
      return;
    }

    if (tag === 'blockquote') {
      children.push(
        new Paragraph({
          indent: { left: 720 },
          border: { left: { style: BorderStyle.SINGLE, size: 18, color: 'CBD5E1', space: 12 } },
          spacing: { before: 120, after: 120 },
          children: collectParagraphChildren(el, { italics: true, color: '475569' }),
        }),
      );
      return;
    }

    if (tag === 'pre') {
      const lines = (el.textContent ?? '').split('\n');
      for (const line of lines) {
        children.push(
          new Paragraph({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
            spacing: { line: 260 },
            children: [new TextRun({ text: line || ' ', font: 'Courier New', size: 20, color: '0F172A' })],
          }),
        );
      }
      return;
    }

    if (tag === 'table') {
      const tbl = buildTableNode(el);
      if (tbl) children.push(tbl);
      return;
    }

    if (tag === 'hr') {
      children.push(
        new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 1 } },
          spacing: { before: 120, after: 120 },
          children: [],
        }),
      );
      return;
    }

    // Handle callouts, columns, toggle blocks, text boxes gracefully without dropping content.
    if (tag === 'div' && el.children.length > 0 && !el.querySelector(':scope > br')) {
      for (const child of Array.from(el.children)) {
        await processNode(child);
      }
      return;
    }

    const imgInside = el.querySelector('img');
    if (imgInside) {
      await processNode(imgInside);
      return;
    }

    const lineSpacing = cssLineHeightToDocx(getInlineStyleValue(el, 'line-height')) ?? defaultLineSpacing;
    children.push(
      new Paragraph({
        alignment: mapAlignment(el),
        spacing: { after: 0, line: lineSpacing },
        pageBreakBefore: pendingPageBreak || undefined,
        children: collectParagraphChildren(el),
      }),
    );
    pendingPageBreak = false;
  };

  for (const node of Array.from(docDom.body.children)) {
    const prevLen = children.length;
    await processNode(node);
    // If a non-paragraph block (table, image, list, code block) consumed a pending break, insert a native PageBreak right before it.
    if (
      pendingPageBreak &&
      children.length > prevLen &&
      node.getAttribute('data-type') !== 'page-break' &&
      node.getAttribute('data-type') !== 'section-break'
    ) {
      children.splice(prevLen, 0, new Paragraph({ children: [new PageBreak()] }));
      pendingPageBreak = false;
    }
  }

  // Append footnotes cleanly at the end for full Word & Google Docs visibility.
  if (ps?.footnotes && ps.footnotes.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 320, after: 80 },
        border: { top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 4 } },
        children: [new TextRun({ text: 'Footnotes', bold: true, size: 22 })],
      }),
    );
    ps.footnotes.forEach((n, idx) => {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [new TextRun({ text: `[${idx + 1}] `, bold: true, size: 18 }), new TextRun({ text: n.text, size: 18 })],
        }),
      );
    });
  }

  if (children.length === 0) {
    children.push(new Paragraph({ text: '' }));
  }

  const paperDim = PAPER_DIMENSIONS[ps?.paperSize ?? 'a4'];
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
    styles: {
      default: {
        document: {
          run: { font: defaultFont, size: defaultSize, color: '111111' },
          paragraph: { spacing: { after: 0, line: defaultLineSpacing } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: 'slate-ordered',
          levels: [0, 1, 2, 3].map((level) => ({
            level,
            format: 'decimal',
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: 360 * (level + 1), hanging: 240 } } },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pxToTwips(paperDim.width),
              height: pxToTwips(paperDim.height),
              orientation: ps?.orientation === 'landscape' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: {
              top: pxToTwips(ps?.topMargin ?? 56),
              bottom: pxToTwips(ps?.bottomMargin ?? 56),
              left: pxToTwips(options.leftMargin ?? 56),
              right: pxToTwips(options.rightMargin ?? 56),
            },
          },
          column: ps?.columns && ps.columns > 1 ? { count: ps.columns, space: 480 } : undefined,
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
