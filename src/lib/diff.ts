import type { DiffLine, InlineDiffPart } from '@/types/document';

const MAX_LCS_CELLS = 250_000;

function splitLines(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (normalized === '') return [];
  return normalized.split('\n');
}

export function computeLineDiff(oldText: string, newText: string): { lines: DiffLine[]; additions: number; deletions: number } {
  const oldLines = splitLines(oldText);
  const newLines = splitLines(newText);

  let prefix = 0;
  while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) {
    prefix++;
  }

  let suffix = 0;
  while (
    suffix < oldLines.length - prefix &&
    suffix < newLines.length - prefix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix++;
  }

  const result: DiffLine[] = [];
  let additions = 0;
  let deletions = 0;

  for (let i = 0; i < prefix; i++) {
    result.push({
      type: 'equal',
      content: oldLines[i],
      oldLineNumber: i + 1,
      newLineNumber: i + 1,
    });
  }

  const oldMid = oldLines.slice(prefix, oldLines.length - suffix);
  const newMid = newLines.slice(prefix, newLines.length - suffix);

  const m = oldMid.length;
  const n = newMid.length;

  if (m === 0 && n > 0) {
    for (let j = 0; j < n; j++) {
      additions++;
      result.push({
        type: 'insert',
        content: newMid[j],
        oldLineNumber: null,
        newLineNumber: prefix + j + 1,
      });
    }
  } else if (n === 0 && m > 0) {
    for (let i = 0; i < m; i++) {
      deletions++;
      result.push({
        type: 'delete',
        content: oldMid[i],
        oldLineNumber: prefix + i + 1,
        newLineNumber: null,
      });
    }
  } else if (m > 0 && n > 0) {
    if (m * n <= MAX_LCS_CELLS) {
      const cols = n + 1;
      const dp = new Uint32Array((m + 1) * cols);

      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          if (oldMid[i] === newMid[j]) {
            dp[i * cols + j] = dp[(i + 1) * cols + (j + 1)] + 1;
          } else {
            const down = dp[(i + 1) * cols + j];
            const right = dp[i * cols + (j + 1)];
            dp[i * cols + j] = down >= right ? down : right;
          }
        }
      }

      let i = 0;
      let j = 0;
      while (i < m && j < n) {
        if (oldMid[i] === newMid[j]) {
          result.push({
            type: 'equal',
            content: oldMid[i],
            oldLineNumber: prefix + i + 1,
            newLineNumber: prefix + j + 1,
          });
          i++;
          j++;
        } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
          deletions++;
          result.push({
            type: 'delete',
            content: oldMid[i],
            oldLineNumber: prefix + i + 1,
            newLineNumber: null,
          });
          i++;
        } else {
          additions++;
          result.push({
            type: 'insert',
            content: newMid[j],
            oldLineNumber: null,
            newLineNumber: prefix + j + 1,
          });
          j++;
        }
      }

      while (i < m) {
        deletions++;
        result.push({
          type: 'delete',
          content: oldMid[i],
          oldLineNumber: prefix + i + 1,
          newLineNumber: null,
        });
        i++;
      }

      while (j < n) {
        additions++;
        result.push({
          type: 'insert',
          content: newMid[j],
          oldLineNumber: null,
          newLineNumber: prefix + j + 1,
        });
        j++;
      }
    } else {
      // Guard fallback for very large changed regions to keep UI instantaneous.
      for (let i = 0; i < m; i++) {
        deletions++;
        result.push({
          type: 'delete',
          content: oldMid[i],
          oldLineNumber: prefix + i + 1,
          newLineNumber: null,
        });
      }
      for (let j = 0; j < n; j++) {
        additions++;
        result.push({
          type: 'insert',
          content: newMid[j],
          oldLineNumber: null,
          newLineNumber: prefix + j + 1,
        });
      }
    }
  }

  const oldSuffixStart = oldLines.length - suffix;
  const newSuffixStart = newLines.length - suffix;
  for (let k = 0; k < suffix; k++) {
    result.push({
      type: 'equal',
      content: oldLines[oldSuffixStart + k],
      oldLineNumber: oldSuffixStart + k + 1,
      newLineNumber: newSuffixStart + k + 1,
    });
  }

  return { lines: result, additions, deletions };
}

export function computeInlineDiff(oldLine: string, newLine: string): { oldParts: InlineDiffPart[]; newParts: InlineDiffPart[] } {
  const oldTokens = oldLine.split(/(\s+)/);
  const newTokens = newLine.split(/(\s+)/);

  let prefix = 0;
  while (prefix < oldTokens.length && prefix < newTokens.length && oldTokens[prefix] === newTokens[prefix]) {
    prefix++;
  }

  let suffix = 0;
  while (
    suffix < oldTokens.length - prefix &&
    suffix < newTokens.length - prefix &&
    oldTokens[oldTokens.length - 1 - suffix] === newTokens[newTokens.length - 1 - suffix]
  ) {
    suffix++;
  }

  const prefixText = oldTokens.slice(0, prefix).join('');
  const oldMidText = oldTokens.slice(prefix, oldTokens.length - suffix).join('');
  const newMidText = newTokens.slice(prefix, newTokens.length - suffix).join('');
  const suffixText = oldTokens.slice(oldTokens.length - suffix).join('');

  const oldParts: InlineDiffPart[] = [];
  const newParts: InlineDiffPart[] = [];

  if (prefixText) {
    oldParts.push({ type: 'equal', text: prefixText });
    newParts.push({ type: 'equal', text: prefixText });
  }
  if (oldMidText) oldParts.push({ type: 'delete', text: oldMidText });
  if (newMidText) newParts.push({ type: 'insert', text: newMidText });
  if (suffixText) {
    oldParts.push({ type: 'equal', text: suffixText });
    newParts.push({ type: 'equal', text: suffixText });
  }

  return { oldParts, newParts };
}

export function formatUnifiedDiff(lines: DiffLine[], oldLabel = 'previous', newLabel = 'current'): string {
  const body = lines.map((line) => {
    const prefix = line.type === 'insert' ? '+' : line.type === 'delete' ? '-' : ' ';
    return `${prefix}${line.content}`;
  });
  return [`--- ${oldLabel}`, `+++ ${newLabel}`, ...body].join('\n');
}
