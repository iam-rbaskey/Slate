import type { DocumentKind, DocumentPreviewBlock } from '@/types/document';

const MAX_SCAN_CHARS = 16_000;
const MAX_PREVIEW_BLOCKS = 6;
const MAX_TOTAL_CHARS = 380;
const MAX_BLOCK_CHARS = 140;
const MAX_CODE_CHARS = 220;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
};

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith('#x')) {
      const code = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    if (lower.startsWith('#')) {
      const code = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[lower] ?? match;
  });
}

function stripTags(html: string, preserveNewlines = false): string {
  let text = html.replace(/<br\s*\/?>/gi, preserveNewlines ? '\n' : ' ');
  text = text.replace(/<[^>]*>/g, '');
  text = decodeHtmlEntities(text);
  if (preserveNewlines) {
    return text
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => line.replace(/\s+$/g, ''))
      .join('\n')
      .trim();
  }
  return text.replace(/\s+/g, ' ').trim();
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen).trimEnd()}…`;
}

/**
 * Extracts a tiny XSS-safe plain-text overview from document HTML on the server
 * so grid thumbnails show real opening content without shipping full document HTML.
 */
export function extractDocumentPreview(rawHtml: string | null | undefined, kind?: DocumentKind): DocumentPreviewBlock[] {
  if (!rawHtml) return [];

  const slice = rawHtml.slice(0, MAX_SCAN_CHARS).replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, '');
  if (!slice.trim()) return [];

  const blocks: DocumentPreviewBlock[] = [];
  let totalChars = 0;

  const pushBlock = (type: DocumentPreviewBlock['type'], text: string, maxLen = MAX_BLOCK_CHARS) => {
    if (!text || blocks.length >= MAX_PREVIEW_BLOCKS || totalChars >= MAX_TOTAL_CHARS) return;
    const budget = Math.min(maxLen, MAX_TOTAL_CHARS - totalChars);
    if (budget <= 0) return;
    const clipped = truncateText(text, budget);
    blocks.push({ type, text: clipped });
    totalChars += clipped.length;
  };

  // Match non-nested top-level / common structural blocks in document order.
  const blockRegex = /<(h[1-6]|pre|blockquote|li|table|p)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(slice)) !== null) {
    if (blocks.length >= MAX_PREVIEW_BLOCKS || totalChars >= MAX_TOTAL_CHARS) break;
    const tag = match[1].toLowerCase();
    const inner = match[2];

    if (tag === 'pre') {
      const code = stripTags(inner, true);
      if (code) pushBlock('code', code, MAX_CODE_CHARS);
      continue;
    }

    if (tag === 'table') {
      const cells: string[] = [];
      const cellRegex = /<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi;
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellRegex.exec(inner)) !== null && cells.length < 4) {
        const cellText = stripTags(cellMatch[2]);
        if (cellText) cells.push(truncateText(cellText, 24));
      }
      if (cells.length > 0) pushBlock('table', cells.join(' · '), MAX_BLOCK_CHARS);
      continue;
    }

    const cleaned = stripTags(inner);
    if (!cleaned) continue;

    if (tag.startsWith('h')) pushBlock('heading', cleaned, 80);
    else if (tag === 'blockquote') pushBlock('quote', cleaned, MAX_BLOCK_CHARS);
    else if (tag === 'li') pushBlock('list', cleaned, 96);
    else pushBlock(kind === 'json' || kind === 'code' ? 'code' : 'text', cleaned, MAX_BLOCK_CHARS);
  }

  // Fallback for raw text / HTML fragments without standard block wrappers.
  if (blocks.length === 0) {
    const plain = stripTags(slice, kind === 'json' || kind === 'code' || kind === 'markdown');
    if (plain) {
      if (kind === 'json' || kind === 'code') {
        pushBlock('code', plain, MAX_CODE_CHARS);
      } else {
        for (const line of plain.split(/\n+/)) {
          const trimmed = line.trim();
          if (trimmed) pushBlock('text', trimmed, MAX_BLOCK_CHARS);
        }
      }
    }
  }

  return blocks;
}
