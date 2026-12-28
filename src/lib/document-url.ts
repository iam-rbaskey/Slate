const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PUBLIC_ID_REGEX = /^[A-Za-z0-9]{8,16}$/;
const BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export const PUBLIC_ID_LENGTH = 10;

/**
 * Generates a cryptographically random, URL-safe base62 public ID (no hyphens,
 * so parsing `slug-publicId` from the last hyphen is always unambiguous).
 */
export function generatePublicId(length = PUBLIC_ID_LENGTH): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += BASE62_ALPHABET[bytes[i] % BASE62_ALPHABET.length];
  }
  return out;
}

/**
 * Converts a document title into a clean, URL-safe lowercase slug.
 */
export function slugifyTitle(title: string, maxLength = 48): string {
  const normalized = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');

  return normalized || 'doc';
}

export function getDocumentSlug(title: string, publicId: string): string {
  return `${slugifyTitle(title)}-${publicId}`;
}

export function getDocumentPath(doc: { id: string; title: string; publicId?: string | null }): string {
  if (doc.publicId && PUBLIC_ID_REGEX.test(doc.publicId)) {
    return `/documents/${getDocumentSlug(doc.title, doc.publicId)}`;
  }
  return `/documents/${doc.id}`;
}

export type ParsedDocumentParam =
  { kind: 'uuid'; value: string } | { kind: 'publicId'; value: string } | { kind: 'invalid'; value: string };

/**
 * Accepts:
 * - Legacy UUID: `0662698c-21bb-46cb-930e-ab22afffa7b5`
 * - Bare public ID: `k9Xp2mQ7aL`
 * - Option B slug + public ID: `project-proposal-k9Xp2mQ7aL`
 */
export function parseDocumentParam(rawParam: string): ParsedDocumentParam {
  const trimmed = rawParam.trim();
  if (UUID_REGEX.test(trimmed)) {
    return { kind: 'uuid', value: trimmed };
  }
  if (PUBLIC_ID_REGEX.test(trimmed)) {
    return { kind: 'publicId', value: trimmed };
  }

  const lastDash = trimmed.lastIndexOf('-');
  if (lastDash > 0) {
    const suffix = trimmed.slice(lastDash + 1);
    if (PUBLIC_ID_REGEX.test(suffix)) {
      return { kind: 'publicId', value: suffix };
    }
  }

  return { kind: 'invalid', value: trimmed };
}
