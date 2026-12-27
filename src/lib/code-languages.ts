import type { DocumentKind } from '@/types/document';

export interface LanguageOption {
  label: string;
  value: string;
  extensions: string[];
}

export const CODE_LANGUAGES: LanguageOption[] = [
  { label: 'Plain Text', value: 'text', extensions: ['txt', 'log'] },
  { label: 'JSON', value: 'json', extensions: ['json', 'jsonc'] },
  { label: 'Markdown', value: 'markdown', extensions: ['md', 'markdown', 'mdx'] },
  { label: 'TypeScript', value: 'typescript', extensions: ['ts', 'tsx', 'mts', 'cts'] },
  { label: 'JavaScript', value: 'javascript', extensions: ['js', 'jsx', 'mjs', 'cjs'] },
  { label: 'Python', value: 'python', extensions: ['py'] },
  { label: 'HTML', value: 'html', extensions: ['html', 'htm'] },
  { label: 'CSS', value: 'css', extensions: ['css', 'scss', 'less'] },
  { label: 'SQL', value: 'sql', extensions: ['sql'] },
  { label: 'Bash / Shell', value: 'bash', extensions: ['sh', 'bash', 'zsh', 'env'] },
  { label: 'Go', value: 'go', extensions: ['go'] },
  { label: 'Rust', value: 'rust', extensions: ['rs'] },
  { label: 'Java', value: 'java', extensions: ['java', 'kt'] },
  { label: 'C / C++', value: 'cpp', extensions: ['c', 'h', 'cpp', 'hpp', 'cc'] },
  { label: 'C#', value: 'csharp', extensions: ['cs'] },
  { label: 'Ruby', value: 'ruby', extensions: ['rb'] },
  { label: 'PHP', value: 'php', extensions: ['php'] },
  { label: 'YAML', value: 'yaml', extensions: ['yaml', 'yml'] },
  { label: 'TOML', value: 'toml', extensions: ['toml', 'ini'] },
  { label: 'XML', value: 'xml', extensions: ['xml', 'svg'] },
  { label: 'GraphQL', value: 'graphql', extensions: ['graphql', 'gql'] },
];

export const ACCEPTED_IMPORT_EXTENSIONS = CODE_LANGUAGES.flatMap((lang) => lang.extensions.map((ext) => `.${ext}`)).join(',');

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? (parts.pop() ?? '') : '';
}

export function detectLanguageFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('dockerfile')) return 'bash';

  const ext = getFileExtension(lower);
  const found = CODE_LANGUAGES.find((lang) => lang.extensions.includes(ext));
  return found?.value ?? 'text';
}

export function detectKindFromFilename(filename: string): DocumentKind {
  const ext = getFileExtension(filename);
  if (ext === 'json' || ext === 'jsonc') return 'json';
  if (ext === 'md' || ext === 'markdown' || ext === 'mdx') return 'markdown';
  if (ext === 'txt') return 'doc';
  return 'code';
}

export function getLanguageLabel(value?: string): string {
  if (!value) return 'Plain Text';
  return CODE_LANGUAGES.find((lang) => lang.value === value)?.label ?? value.toUpperCase();
}

export type TokenType = 'plain' | 'keyword' | 'string' | 'number' | 'comment' | 'key' | 'boolean' | 'punctuation';

export interface CodeToken {
  type: TokenType;
  text: string;
}

const GENERAL_KEYWORDS = new Set([
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'def',
  'default',
  'delete',
  'do',
  'elif',
  'else',
  'enum',
  'export',
  'extends',
  'finally',
  'fn',
  'for',
  'from',
  'func',
  'function',
  'if',
  'impl',
  'import',
  'in',
  'interface',
  'let',
  'match',
  'new',
  'of',
  'package',
  'private',
  'pub',
  'public',
  'return',
  'select',
  'static',
  'struct',
  'switch',
  'throw',
  'try',
  'type',
  'typeof',
  'use',
  'var',
  'void',
  'where',
  'while',
  'with',
  'yield',
]);

const BOOLEAN_LITERALS = new Set(['true', 'false', 'null', 'undefined', 'None', 'True', 'False', 'nil']);

const TOKEN_PATTERN =
  /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|--[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|[{}[\]():;,=<>+\-*/%!&|?.]+)/g;

export function tokenizeCodeLine(line: string, language?: string): CodeToken[] {
  const isJson = language === 'json';
  const isHashComment = language === 'python' || language === 'bash' || language === 'yaml' || language === 'toml' || language === 'ruby';
  const isSql = language === 'sql';

  const tokens: CodeToken[] = [];
  let lastIndex = 0;

  TOKEN_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TOKEN_PATTERN.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'plain', text: line.slice(lastIndex, match.index) });
    }

    const value = match[0];
    const rest = line.slice(match.index + value.length);

    let type: TokenType = 'plain';
    if (value.startsWith('//') || value.startsWith('/*')) {
      type = 'comment';
    } else if (value.startsWith('#')) {
      type = isHashComment || !isJson ? 'comment' : 'plain';
    } else if (value.startsWith('--')) {
      type = isSql ? 'comment' : 'punctuation';
    } else if (value.startsWith('"') || value.startsWith("'") || value.startsWith('`')) {
      if (isJson && /^\s*:/.test(rest)) {
        type = 'key';
      } else {
        type = 'string';
      }
    } else if (/^\d/.test(value)) {
      type = 'number';
    } else if (BOOLEAN_LITERALS.has(value)) {
      type = 'boolean';
    } else if (!isJson && GENERAL_KEYWORDS.has(value.toLowerCase())) {
      type = 'keyword';
    } else if (/^[{}[\]():;,=<>+\-*/%!&|?.]+$/.test(value)) {
      type = 'punctuation';
    }

    tokens.push({ type, text: value });
    lastIndex = match.index + value.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'plain', text: line.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: 'plain', text: '' }];
}

export const TOKEN_CLASS_MAP: Record<TokenType, string> = {
  plain: 'text-slate-100',
  keyword: 'text-purple-300 font-medium',
  string: 'text-emerald-300',
  number: 'text-amber-300',
  comment: 'text-slate-400 italic',
  key: 'text-sky-300',
  boolean: 'text-orange-300',
  punctuation: 'text-slate-400',
};
