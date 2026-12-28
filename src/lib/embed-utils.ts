export type EmbedProvider = 'youtube' | 'loom' | 'figma' | 'maps' | 'bookmark';

export interface ParsedEmbed {
  provider: EmbedProvider;
  originalUrl: string;
  embedUrl: string | null;
  domain: string;
}

/**
 * Validates strictly http/https URLs and converts known providers into safe embed URLs.
 * Rejects javascript:, data:, vbscript:, and malformed inputs.
 */
export function parseEmbedUrl(raw: string): ParsedEmbed | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null;
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();

  // YouTube
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'm.youtube.com') {
    let videoId = url.searchParams.get('v');
    if (!videoId && host === 'youtu.be') {
      videoId = url.pathname.slice(1).split('/')[0] || null;
    }
    if (!videoId && url.pathname.startsWith('/embed/')) {
      videoId = url.pathname.replace('/embed/', '').split('/')[0] || null;
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        provider: 'youtube',
        originalUrl: url.toString(),
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        domain: host,
      };
    }
  }

  // Loom
  if (host === 'loom.com' && url.pathname.startsWith('/share/')) {
    const id = url.pathname.replace('/share/', '').split('/')[0];
    if (id && /^[a-zA-Z0-9]+$/.test(id)) {
      return {
        provider: 'loom',
        originalUrl: url.toString(),
        embedUrl: `https://www.loom.com/embed/${id}`,
        domain: host,
      };
    }
  }

  // Figma
  if (
    host === 'figma.com' &&
    (url.pathname.startsWith('/file/') || url.pathname.startsWith('/design/') || url.pathname.startsWith('/proto/'))
  ) {
    return {
      provider: 'figma',
      originalUrl: url.toString(),
      embedUrl: `https://www.figma.com/embed?embed_host=slate&url=${encodeURIComponent(url.toString())}`,
      domain: host,
    };
  }

  // Google Maps embed URL
  if ((host === 'google.com' || host === 'maps.google.com') && url.pathname.includes('/maps/embed')) {
    return {
      provider: 'maps',
      originalUrl: url.toString(),
      embedUrl: url.toString(),
      domain: host,
    };
  }

  return {
    provider: 'bookmark',
    originalUrl: url.toString(),
    embedUrl: null,
    domain: host,
  };
}
