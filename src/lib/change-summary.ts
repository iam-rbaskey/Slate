function countMatches(input: string, pattern: RegExp): number {
  return (input.match(pattern) ?? []).length;
}

function diffFlag(prev: string, next: string, pattern: RegExp): boolean {
  return countMatches(prev, pattern) !== countMatches(next, pattern) || prev.match(pattern)?.join('|') !== next.match(pattern)?.join('|');
}

/**
 * Generates a plain-language summary of what changed between two versions
 * so normal document users never have to write manual "commit" messages.
 */
export function describeDocumentChange(options: {
  prevTitle: string | null;
  nextTitle: string;
  prevContent: string | null;
  nextContent: string;
  prevPlainText: string | null;
  nextPlainText: string;
  additions: number;
  deletions: number;
}): string {
  const { prevTitle, nextTitle, prevContent, nextContent, prevPlainText, nextPlainText, additions, deletions } = options;

  if (prevContent === null || prevTitle === null || prevPlainText === null) {
    return 'Original version';
  }

  const titleChanged = prevTitle !== nextTitle;
  const contentChanged = prevContent !== nextContent;
  const textChanged = prevPlainText !== nextPlainText;

  if (titleChanged && !contentChanged) {
    return 'Renamed document';
  }

  if (contentChanged && !textChanged) {
    if (diffFlag(prevContent, nextContent, /font-family\s*:[^;"']+/gi)) return 'Changed font';
    if (diffFlag(prevContent, nextContent, /font-size\s*:[^;"']+/gi)) return 'Changed font size';
    if (diffFlag(prevContent, nextContent, /(?:^|[\s;"'])color\s*:[^;"']+/gi)) return 'Changed text color';
    if (diffFlag(prevContent, nextContent, /background-color\s*:[^;"']+/gi)) return 'Changed highlight';
    if (diffFlag(prevContent, nextContent, /text-align\s*:[^;"']+/gi)) return 'Changed alignment';
    if (diffFlag(prevContent, nextContent, /line-height\s*:[^;"']+/gi)) return 'Changed line spacing';
    if (diffFlag(prevContent, nextContent, /<h[1-6]\b/gi)) return 'Changed heading style';
    if (diffFlag(prevContent, nextContent, /<(?:strong|b|em|i|u|s|del)\b/gi)) return 'Updated text styling';
    if (diffFlag(prevContent, nextContent, /<(?:ul|ol)\b/gi)) return 'Updated list formatting';
    if (diffFlag(prevContent, nextContent, /<a\b[^>]*>/gi)) return 'Updated link';
    if (diffFlag(prevContent, nextContent, /<table\b/gi)) return 'Updated table formatting';
    return 'Updated formatting';
  }

  if (textChanged) {
    if (countMatches(prevContent, /<img\b/gi) !== countMatches(nextContent, /<img\b/gi)) return 'Updated images';
    if (countMatches(prevContent, /<table\b/gi) !== countMatches(nextContent, /<table\b/gi)) return 'Updated table';
    if (countMatches(prevContent, /<pre\b/gi) !== countMatches(nextContent, /<pre\b/gi)) return 'Updated code snippet';
    if (additions > 0 && deletions === 0) return titleChanged ? 'Renamed and added content' : 'Added content';
    if (deletions > 0 && additions === 0) return titleChanged ? 'Renamed and removed content' : 'Removed content';
    return titleChanged ? 'Renamed and edited content' : 'Edited content';
  }

  return 'Saved changes';
}
