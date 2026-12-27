import type { JSONContent } from '@tiptap/core';

import type { DocumentKind } from '@/types/document';

import { detectKindFromFilename, detectLanguageFromFilename } from './code-languages';

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function renderInlineMarkdown(raw: string): string {
  const codeSpans: string[] = [];
  let text = raw.replace(/`([^`]+)`/g, (_m, code: string) => {
    const idx = codeSpans.push(`<code>${escapeHtml(code)}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });

  text = escapeHtml(text);

  // Images before links
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt: string, src: string) => `<img src="${src}" alt="${alt}" />`);
  // Links
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => `<a href="${href}">${label}</a>`);
  // Bold + italic
  text = text.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  // Italic
  text = text.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
  text = text.replace(/(?<!_)_([^_]+)_(?!_)/g, '<em>$1</em>');
  // Strikethrough
  text = text.replace(/~~([^~]+)~~/g, '<s>$1</s>');

  return text.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx: string) => codeSpans[Number(idx)] ?? '');
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(line);
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const out: string[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fenceMatch = line.match(/^\s*```([A-Za-z0-9_+#-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      out.push(`<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInlineMarkdown(headingMatch[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // Table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const headHtml = `<tr>${headers.map((h) => `<th><p>${renderInlineMarkdown(h)}</p></th>`).join('')}</tr>`;
      const bodyHtml = rows
        .map((row) => `<tr>${row.map((cell) => `<td><p>${renderInlineMarkdown(cell)}</p></td>`).join('')}</tr>`)
        .join('');
      out.push(`<table><tbody>${headHtml}${bodyHtml}</tbody></table>`);
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${markdownToHtml(quoteLines.join('\n'))}</blockquote>`);
      continue;
    }

    // Task list
    if (/^\s*[-*+]\s+\[[ xX]\]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+\[[ xX]\]\s+/.test(lines[i])) {
        const taskMatch = lines[i].match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x';
          items.push(
            `<li data-type="taskItem" data-checked="${checked}"><label><input type="checkbox"${checked ? ' checked="checked"' : ''} /><span></span></label><div><p>${renderInlineMarkdown(taskMatch[2])}</p></div></li>`,
          );
        }
        i++;
      }
      out.push(`<ul data-type="taskList">${items.join('')}</ul>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i]) && !/^\s*[-*+]\s+\[[ xX]\]\s+/.test(lines[i])) {
        items.push(`<li><p>${renderInlineMarkdown(lines[i].replace(/^\s*[-*+]\s+/, ''))}</p></li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li><p>${renderInlineMarkdown(lines[i].replace(/^\s*\d+\.\s+/, ''))}</p></li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^\s*```/.test(lines[i]) &&
      !/^#{1,6}\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    out.push(`<p>${paraLines.map((l) => renderInlineMarkdown(l)).join('<br />')}</p>`);
  }

  return out.join('');
}

function inlineHtmlToMarkdown(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_m, c: string) => `\`${decodeHtmlEntities(c)}\``)
      .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
      .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*')
      .replace(/<(s|del|strike)[^>]*>([\s\S]*?)<\/\1>/gi, '~~$2~~')
      .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
      .replace(/<img[^>]*alt="([^"]*)"[^>]*src="([^"]*)"[^>]*\/?>/gi, '![$1]($2)')
      .replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*\/?>/gi, '![$2]($1)')
      .replace(/<img[^>]*src="([^"]*)"[^>]*\/?>/gi, '![]($1)')
      .replace(/<[^>]+>/g, ''),
  );
}

/**
 * Converts editor HTML into clean, readable Markdown/text for export,
 * Markdown view mode, and GitHub-style line diffs. Works on both server and client.
 */
export function htmlToMarkdown(html: string): string {
  if (!html) return '';

  const blocks: string[] = [];
  let source = html.replace(/\r\n/g, '\n');

  // Protect <pre><code> blocks first so inner newlines/tags stay untouched.
  source = source.replace(
    /<pre[^>]*>\s*<code(?:[^>]*class="[^"]*language-([A-Za-z0-9_+#-]+)[^"]*")?[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi,
    (_m, lang: string | undefined, code: string) => {
      const idx = blocks.push(`\`\`\`${lang ?? ''}\n${decodeHtmlEntities(code)}\n\`\`\``) - 1;
      return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
    },
  );

  // Tables
  source = source.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_m, tableInner: string) => {
    const rows = Array.from(tableInner.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)).map((rm) =>
      Array.from(rm[1].matchAll(/<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)).map((cm) =>
        inlineHtmlToMarkdown(cm[1]).replace(/\s+/g, ' ').trim(),
      ),
    );
    if (rows.length === 0) return '';
    const mdRows = [
      `| ${rows[0].join(' | ')} |`,
      `| ${rows[0].map(() => '---').join(' | ')} |`,
      ...rows.slice(1).map((r) => `| ${r.join(' | ')} |`),
    ];
    const idx = blocks.push(mdRows.join('\n')) - 1;
    return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
  });

  // Task lists
  source = source.replace(/<ul[^>]*data-type="taskList"[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    const items = Array.from(inner.matchAll(/<li([^>]*)>([\s\S]*?)<\/li>/gi)).map((lm) => {
      const checked = /data-checked="true"/i.test(lm[1]);
      const content = inlineHtmlToMarkdown(lm[2]).trim();
      return `- [${checked ? 'x' : ' '}] ${content}`;
    });
    const idx = blocks.push(items.join('\n')) - 1;
    return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
  });

  // Unordered lists
  source = source.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    const items = Array.from(inner.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)).map((lm) => `- ${inlineHtmlToMarkdown(lm[1]).trim()}`);
    const idx = blocks.push(items.join('\n')) - 1;
    return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
  });

  // Ordered lists
  source = source.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
    const items = Array.from(inner.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)).map(
      (lm, i) => `${i + 1}. ${inlineHtmlToMarkdown(lm[1]).trim()}`,
    );
    const idx = blocks.push(items.join('\n')) - 1;
    return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
  });

  // Blockquotes
  source = source.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner: string) => {
    const quoted = htmlToMarkdown(inner)
      .split('\n')
      .map((line) => `> ${line}`)
      .join('\n');
    const idx = blocks.push(quoted) - 1;
    return `\n\n\u0000BLOCK${idx}\u0000\n\n`;
  });

  // Headings
  source = source.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl: string, inner: string) => {
    return `\n\n${'#'.repeat(Number(lvl))} ${inlineHtmlToMarkdown(inner).trim()}\n\n`;
  });

  // Horizontal rules
  source = source.replace(/<hr\s*\/?>/gi, '\n\n---\n\n');

  // Paragraphs
  source = source.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_m, inner: string) => {
    return `\n\n${inlineHtmlToMarkdown(inner)}\n\n`;
  });

  // Strip any stray tags and restore protected blocks
  const cleaned = decodeHtmlEntities(source.replace(/<[^>]+>/g, ''))
    .replace(/\u0000BLOCK(\d+)\u0000/g, (_m, idx: string) => blocks[Number(idx)] ?? '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return cleaned;
}

export function buildCodeSnippetHtml(code: string, language: string): string {
  const safeLang = escapeHtml(language || 'text');
  return `<pre><code class="language-${safeLang}">${escapeHtml(code)}</code></pre>`;
}

export interface ParsedImportResult {
  title: string;
  kind: DocumentKind;
  language: string;
  contentHtml: string;
  warning?: string;
}

export function parseImportedFile(filename: string, rawText: string): ParsedImportResult {
  const kind = detectKindFromFilename(filename);
  const language = detectLanguageFromFilename(filename);
  const title = filename.trim() || 'Imported File';

  if (kind === 'json') {
    try {
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const pretty = JSON.stringify(parsed, null, 2);
      return {
        title,
        kind: 'json',
        language: 'json',
        contentHtml: buildCodeSnippetHtml(pretty, 'json'),
      };
    } catch {
      return {
        title,
        kind: 'json',
        language: 'json',
        contentHtml: buildCodeSnippetHtml(rawText, 'json'),
        warning: 'File contained invalid JSON and was imported as raw code.',
      };
    }
  }

  if (kind === 'markdown') {
    return {
      title,
      kind: 'markdown',
      language: 'markdown',
      contentHtml: markdownToHtml(rawText),
    };
  }

  if (kind === 'code') {
    return {
      title,
      kind: 'code',
      language,
      contentHtml: buildCodeSnippetHtml(rawText, language),
    };
  }

  // Plain text
  const paragraphs = rawText
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br />')}</p>`)
    .join('');

  return {
    title,
    kind: 'doc',
    language: 'text',
    contentHtml: paragraphs,
  };
}

export function isTiptapDocJson(value: unknown): value is JSONContent {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as Record<string, unknown>).type === 'doc' &&
    (Array.isArray((value as Record<string, unknown>).content) || (value as Record<string, unknown>).content === undefined)
  );
}
