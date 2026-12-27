import { decodeHtmlEntities } from './importers';

function escapeRtf(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\r?\n/g, '\\par\n')
    .replace(/[^\x00-\x7f]/g, (ch) => `\\u${ch.charCodeAt(0)}?`);
}

/**
 * Generates a valid Rich Text Format (.rtf) document compatible with
 * Microsoft Word, LibreOffice, and macOS TextEdit.
 */
export function htmlToRtf(html: string, title = 'Document'): string {
  let body = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<div[^>]*data-type="page-break"[^>]*><\/div>/gi, '\\page\n')
    .replace(
      /<h1[^>]*>([\s\S]*?)<\/h1>/gi,
      (_m, inner: string) => `{\\b\\fs44 ${escapeRtf(decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')))}\\par}\\par\n`,
    )
    .replace(
      /<h2[^>]*>([\s\S]*?)<\/h2>/gi,
      (_m, inner: string) => `{\\b\\fs36 ${escapeRtf(decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')))}\\par}\\par\n`,
    )
    .replace(
      /<h[3-6][^>]*>([\s\S]*?)<\/h[3-6]>/gi,
      (_m, inner: string) => `{\\b\\fs28 ${escapeRtf(decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')))}\\par}\\par\n`,
    )
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t: string, inner: string) => `{\\b ${inner}}`)
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t: string, inner: string) => `{\\i ${inner}}`)
    .replace(/<u[^>]*>([\s\S]*?)<\/u>/gi, (_m, inner: string) => `{\\ul ${inner}}`)
    .replace(/<(s|del|strike)[^>]*>([\s\S]*?)<\/\1>/gi, (_m, _t: string, inner: string) => `{\\strike ${inner}}`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner: string) => `\\bullet  ${inner}\\par\n`)
    .replace(/<\/p>/gi, '\\par\n')
    .replace(/<hr\s*\/?>/gi, '________________________________\\par\n')
    .replace(/<[^>]+>/g, '');

  // Escape any remaining unescaped plain unicode/specials safely while preserving RTF commands.
  body = decodeHtmlEntities(body).replace(/[^\x00-\x7f]/g, (ch) => `\\u${ch.charCodeAt(0)}?`);

  return `{\\rtf1\\ansi\\deff0\n{\\info{\\title ${escapeRtf(title)}}}\n{\\fonttbl{\\f0 Arial;}}\n\\f0\\fs22\n${body}\n}`;
}

export interface DocumentStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
  sentences: number;
  headings: number;
  images: number;
  tables: number;
  readingMinutes: number;
  speakingMinutes: number;
  estimatedPages: number;
  selectionWords: number;
  selectionCharacters: number;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function computeDocumentStats(plainText: string, html: string, selectionText = ''): DocumentStats {
  const words = countWords(plainText);
  const characters = plainText.length;
  const charactersNoSpaces = plainText.replace(/\s+/g, '').length;
  const paragraphs = plainText
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean).length;
  const sentences = (plainText.match(/[.!?]+(?:\s|$)/g) ?? []).length || (words > 0 ? 1 : 0);
  const headings = (html.match(/<h[1-6]\b/gi) ?? []).length;
  const images = (html.match(/<img\b/gi) ?? []).length;
  const tables = (html.match(/<table\b/gi) ?? []).length;
  const pageBreaks = (html.match(/data-type="page-break"/gi) ?? []).length;

  return {
    words,
    characters,
    charactersNoSpaces,
    paragraphs,
    sentences,
    headings,
    images,
    tables,
    readingMinutes: Math.max(words > 0 ? 1 : 0, Math.ceil(words / 225)),
    speakingMinutes: Math.max(words > 0 ? 1 : 0, Math.ceil(words / 130)),
    estimatedPages: Math.max(1, pageBreaks + Math.ceil(Math.max(1, words) / 450)),
    selectionWords: countWords(selectionText),
    selectionCharacters: selectionText.length,
  };
}
