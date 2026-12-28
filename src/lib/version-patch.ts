/**
 * Compact, lossless HTML/text delta patches for version history storage.
 * Splits along HTML block boundaries and newlines, then trims common prefixes/suffixes
 * inside each changed span so small edits inside long paragraphs take only tens of bytes.
 */

export interface TextPatchPayload {
  v: 1;
  /** Expected UTF-16 length of the base string. */
  b: number;
  /** Expected UTF-16 length of the resulting string. */
  t: number;
  /**
   * Positive integer: copy that many UTF-16 code units from base.
   * Tuple [deleteCount, insertText]: skip deleteCount chars in base, append insertText.
   */
  o: Array<number | [number, string]>;
}

const MAX_CHUNK_LCS_CELLS = 250_000;
const BLOCK_SPLIT_REGEX = /(?=<(?:p|h[1-6]|li|ul|ol|blockquote|pre|tr|table|hr|div)\b)/;

function pushBlockChunks(parts: string[], segment: string): void {
  if (!segment) return;
  for (const chunk of segment.split(BLOCK_SPLIT_REGEX)) {
    if (chunk.length > 0) parts.push(chunk);
  }
}

function splitChunks(text: string): string[] {
  if (text === '') return [];
  const parts: string[] = [];
  let start = 0;

  // Match newline and block boundaries while keeping every character verbatim.
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') {
      pushBlockChunks(parts, text.slice(start, i));
      parts.push('\n');
      start = i + 1;
    }
  }
  pushBlockChunks(parts, text.slice(start));

  return parts;
}

function trimCommonEdges(oldStr: string, newStr: string): { prefix: number; del: number; ins: string; suffix: number } {
  const minLen = Math.min(oldStr.length, newStr.length);
  let prefix = 0;
  while (prefix < minLen && oldStr.charCodeAt(prefix) === newStr.charCodeAt(prefix)) {
    prefix++;
  }

  let suffix = 0;
  while (
    suffix < oldStr.length - prefix &&
    suffix < newStr.length - prefix &&
    oldStr.charCodeAt(oldStr.length - 1 - suffix) === newStr.charCodeAt(newStr.length - 1 - suffix)
  ) {
    suffix++;
  }

  return {
    prefix,
    del: oldStr.length - prefix - suffix,
    ins: newStr.slice(prefix, newStr.length - suffix),
    suffix,
  };
}

function pushKeep(ops: Array<number | [number, string]>, count: number): void {
  if (count <= 0) return;
  const last = ops[ops.length - 1];
  if (typeof last === 'number') {
    ops[ops.length - 1] = last + count;
  } else {
    ops.push(count);
  }
}

function pushEdit(ops: Array<number | [number, string]>, del: number, ins: string): void {
  if (del === 0 && ins.length === 0) return;
  const last = ops[ops.length - 1];
  if (Array.isArray(last)) {
    last[0] += del;
    last[1] += ins;
  } else {
    ops.push([del, ins]);
  }
}

function flushBufferedEdit(ops: Array<number | [number, string]>, oldBuf: string, newBuf: string): void {
  if (!oldBuf && !newBuf) return;
  const { prefix, del, ins, suffix } = trimCommonEdges(oldBuf, newBuf);
  pushKeep(ops, prefix);
  pushEdit(ops, del, ins);
  pushKeep(ops, suffix);
}

/**
 * Computes a serialized JSON delta patch transforming `base` into `target`.
 */
export function createTextPatch(base: string, target: string): string {
  const ops: Array<number | [number, string]> = [];

  if (base === target) {
    if (base.length > 0) ops.push(base.length);
    return JSON.stringify({ v: 1, b: base.length, t: target.length, o: ops } satisfies TextPatchPayload);
  }

  const oldChunks = splitChunks(base);
  const newChunks = splitChunks(target);

  let prefixChunks = 0;
  while (prefixChunks < oldChunks.length && prefixChunks < newChunks.length && oldChunks[prefixChunks] === newChunks[prefixChunks]) {
    pushKeep(ops, oldChunks[prefixChunks].length);
    prefixChunks++;
  }

  let suffixChunks = 0;
  while (
    suffixChunks < oldChunks.length - prefixChunks &&
    suffixChunks < newChunks.length - prefixChunks &&
    oldChunks[oldChunks.length - 1 - suffixChunks] === newChunks[newChunks.length - 1 - suffixChunks]
  ) {
    suffixChunks++;
  }

  const oldMid = oldChunks.slice(prefixChunks, oldChunks.length - suffixChunks);
  const newMid = newChunks.slice(prefixChunks, newChunks.length - suffixChunks);

  const m = oldMid.length;
  const n = newMid.length;

  if (m * n > MAX_CHUNK_LCS_CELLS || m === 0 || n === 0) {
    flushBufferedEdit(ops, oldMid.join(''), newMid.join(''));
  } else {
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
    let pendingOld = '';
    let pendingNew = '';

    while (i < m && j < n) {
      if (oldMid[i] === newMid[j]) {
        flushBufferedEdit(ops, pendingOld, pendingNew);
        pendingOld = '';
        pendingNew = '';
        pushKeep(ops, oldMid[i].length);
        i++;
        j++;
      } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
        pendingOld += oldMid[i];
        i++;
      } else {
        pendingNew += newMid[j];
        j++;
      }
    }

    while (i < m) {
      pendingOld += oldMid[i];
      i++;
    }
    while (j < n) {
      pendingNew += newMid[j];
      j++;
    }

    flushBufferedEdit(ops, pendingOld, pendingNew);
  }

  for (let k = oldChunks.length - suffixChunks; k < oldChunks.length; k++) {
    pushKeep(ops, oldChunks[k].length);
  }

  return JSON.stringify({ v: 1, b: base.length, t: target.length, o: ops } satisfies TextPatchPayload);
}

/**
 * Reconstructs the target string by applying a serialized patch produced by `createTextPatch`.
 */
export function applyTextPatch(base: string, rawPatch: string): string {
  const payload = JSON.parse(rawPatch) as TextPatchPayload;
  if (payload.v !== 1 || !Array.isArray(payload.o)) {
    throw new Error('Unsupported version patch format.');
  }
  if (base.length !== payload.b) {
    throw new Error(`Version patch base length mismatch (expected ${payload.b}, got ${base.length}).`);
  }

  let cursor = 0;
  let result = '';

  for (const op of payload.o) {
    if (typeof op === 'number') {
      if (op < 0 || cursor + op > base.length) {
        throw new Error('Version patch keep operation out of bounds.');
      }
      result += base.slice(cursor, cursor + op);
      cursor += op;
    } else if (Array.isArray(op) && op.length === 2) {
      const [del, ins] = op;
      if (del < 0 || cursor + del > base.length) {
        throw new Error('Version patch edit operation out of bounds.');
      }
      cursor += del;
      result += ins;
    } else {
      throw new Error('Invalid version patch operation.');
    }
  }

  if (cursor !== base.length || result.length !== payload.t) {
    throw new Error('Version patch produced unexpected output length.');
  }

  return result;
}
