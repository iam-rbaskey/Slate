import { type Editor, Extension } from '@tiptap/core';
import { type Node as PmNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

import { type PageGeometry, toUnscaledY } from '@/lib/pagination-geometry';

export interface PageBreakSpec {
  pos: number;
  height: number;
  pageIndex: number; // 1-indexed destination page (e.g. 1 = break pushing onto Page 2)
  kind: 'block' | 'line' | 'manual';
  blockIndex?: number;
}

export interface TableCellPadSpec {
  pos: number;
  padTopPx: number;
  pageIndex: number;
}

export interface PaginationPluginState {
  breaks: PageBreakSpec[];
  tableCellPads: TableCellPadSpec[];
  totalPages: number;
  decorations: DecorationSet;
  forceTick: number;
}

export interface PaginationCallbacks {
  getGeometry: () => PageGeometry & { enabled: boolean };
  onMetricsChange?: (totalPages: number, currentPage: number) => void;
}

// Keep one stable PluginKey across Next.js Fast Refresh so HMR never spawns duplicate `$1`, `$2` keys.
const globalStore = globalThis as typeof globalThis & { __slatePaginationKeyV3?: PluginKey<PaginationPluginState> };
export const paginationPluginKey: PluginKey<PaginationPluginState> =
  globalStore.__slatePaginationKeyV3 ?? (globalStore.__slatePaginationKeyV3 = new PluginKey<PaginationPluginState>('slatePagination'));

const INDIVISIBLE_TYPES = new Set([
  'imageResize',
  'image',
  'chartBlock',
  'calloutBlock',
  'embedBlock',
  'mathBlock',
  'tableOfContents',
  'textBox',
  'columnGroup',
  'toggleSection',
  'toggleHeading',
]);

const CONTAINER_TYPES = new Set(['bulletList', 'orderedList', 'taskList', 'listItem', 'taskItem', 'blockquote']);
const LINE_TEXTBLOCK_TYPES = new Set(['paragraph', 'codeBlock']);
const ORPHAN_NEXT_LINE_MIN_PX = 24;
const DIFF_EPSILON_PX = 1;
const RAPID_TYPING_THROTTLE_MS = 60;
const LARGE_DOC_PAGE_THRESHOLD = 5;

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pagination: {
      recomputePagination: () => ReturnType;
    };
  }
}

function createBreakWidgetElement(spec: PageBreakSpec): HTMLElement {
  const roundedH = Math.max(0, Math.round(spec.height * 100) / 100);
  const el = document.createElement('span');
  el.className = 'slate-page-break-widget';
  el.dataset.pgPos = String(spec.pos);
  el.dataset.pgH = String(roundedH);
  el.dataset.pgIndex = String(spec.pageIndex);
  el.dataset.pgKind = spec.kind;
  el.contentEditable = 'false';
  el.setAttribute('aria-hidden', 'true');
  el.style.display = 'block';
  el.style.width = '100%';
  el.style.height = `${roundedH}px`;
  el.style.minHeight = `${roundedH}px`;
  el.style.maxHeight = `${roundedH}px`;
  el.style.pointerEvents = 'none';
  el.style.userSelect = 'none';
  el.style.flexShrink = '0';
  return el;
}

function buildDecorations(doc: PmNode, breaks: PageBreakSpec[], tableCellPads: TableCellPadSpec[], enabled: boolean): DecorationSet {
  if (!enabled || (breaks.length === 0 && tableCellPads.length === 0)) return DecorationSet.empty;

  const decos: Decoration[] = [];

  for (const spec of breaks) {
    if (spec.pos < 0 || spec.pos > doc.content.size) continue;
    const roundedH = Math.max(0, Math.round(spec.height * 100) / 100);
    decos.push(
      Decoration.widget(spec.pos, () => createBreakWidgetElement(spec), {
        side: -1,
        ignoreSelection: true,
        key: `pg-${spec.kind}-${spec.pageIndex}-${spec.pos}-${Math.round(spec.height)}`,
        pgHeight: roundedH,
      }),
    );
  }

  for (const pad of tableCellPads) {
    const node = doc.nodeAt(pad.pos);
    if (!node) continue;
    const rounded = Math.max(0, Math.round(pad.padTopPx * 100) / 100);
    decos.push(
      Decoration.node(
        pad.pos,
        pad.pos + node.nodeSize,
        {
          'data-slate-cell-pad': String(rounded),
          style: `padding-top: ${rounded}px !important;`,
        },
        { pgCellPad: rounded },
      ),
    );
  }

  return DecorationSet.create(doc, decos);
}

function statesDiffer(
  prev: PaginationPluginState | undefined,
  nextBreaks: PageBreakSpec[],
  nextPads: TableCellPadSpec[],
  nextTotal: number,
) {
  if (!prev) return true;
  if (prev.totalPages !== nextTotal) return true;
  if (prev.breaks.length !== nextBreaks.length) return true;
  if (prev.tableCellPads.length !== nextPads.length) return true;

  for (let i = 0; i < nextBreaks.length; i++) {
    const a = prev.breaks[i];
    const b = nextBreaks[i];
    if (a.pos !== b.pos || a.pageIndex !== b.pageIndex || a.kind !== b.kind || Math.abs(a.height - b.height) > DIFF_EPSILON_PX) {
      return true;
    }
  }
  for (let i = 0; i < nextPads.length; i++) {
    const a = prev.tableCellPads[i];
    const b = nextPads[i];
    if (a.pos !== b.pos || a.pageIndex !== b.pageIndex || Math.abs(a.padTopPx - b.padTopPx) > DIFF_EPSILON_PX) {
      return true;
    }
  }
  return false;
}

interface ActiveWidgetEntry {
  pos: number;
  height: number;
}

interface ActiveCellPadEntry {
  pos: number;
  padTop: number;
}

function computePaginationLayout(
  view: EditorView,
  geo: PageGeometry & { enabled: boolean },
): { breaks: PageBreakSpec[]; tableCellPads: TableCellPadSpec[]; totalPages: number } | null {
  if (!geo.enabled) {
    return { breaks: [], tableCellPads: [], totalPages: 1 };
  }
  if (!view.dom.isConnected) {
    return null;
  }

  const { doc } = view.state;
  const rootTop = view.dom.getBoundingClientRect().top;
  const scale = geo.scale;

  const existingState = paginationPluginKey.getState(view.state);
  const existingDecos = existingState?.decorations.find() ?? [];

  // Read currently mapped spacer widget positions & heights from ProseMirror's DecorationSet so
  // typing/pasting before a break never leaves stale DOM dataset offsets.
  const activeWidgets: ActiveWidgetEntry[] = existingDecos
    .map((d) => {
      const spec = d.spec as { pgHeight?: number };
      return typeof spec.pgHeight === 'number' ? { pos: d.from, height: spec.pgHeight } : null;
    })
    .filter((w): w is ActiveWidgetEntry => w !== null)
    .sort((a, b) => a.pos - b.pos);

  const activeCellPads: ActiveCellPadEntry[] = existingDecos
    .map((d) => {
      const spec = d.spec as { pgCellPad?: number };
      return typeof spec.pgCellPad === 'number' ? { pos: d.from, padTop: spec.pgCellPad } : null;
    })
    .filter((p): p is ActiveCellPadEntry => p !== null)
    .sort((a, b) => a.pos - b.pos);

  const existingOffsetBefore = (pos: number): number => {
    let sum = 0;
    for (const w of activeWidgets) {
      if (w.pos <= pos) sum += w.height;
      else break;
    }
    return sum;
  };

  const existingOffsetInside = (fromPos: number, toPos: number): number => {
    let sum = 0;
    for (const w of activeWidgets) {
      if (w.pos > fromPos && w.pos < toPos) sum += w.height;
      else if (w.pos >= toPos) break;
    }
    return sum;
  };

  const existingCellPadInside = (fromPos: number, toPos: number): number => {
    let maxPad = 0;
    for (const p of activeCellPads) {
      if (p.pos >= fromPos && p.pos < toPos && p.padTop > maxPad) maxPad = p.padTop;
    }
    return maxPad;
  };

  const naturalTopAt = (pos: number): number => {
    const c = view.coordsAtPos(pos);
    return toUnscaledY(c.top, rootTop, scale) - existingOffsetBefore(pos);
  };

  const naturalBottomAt = (pos: number): number => {
    const c = view.coordsAtPos(pos);
    return toUnscaledY(c.bottom, rootTop, scale) - existingOffsetBefore(pos);
  };

  const breaks: PageBreakSpec[] = [];
  const tableCellPads: TableCellPadSpec[] = [];
  let pageIndex = 0;
  let virtualAdded = 0;
  let maxBottomY = geo.marginTopPx;

  const getBlockBounds = (pos: number, node: PmNode): { top: number; bottom: number; el: HTMLElement | null } | null => {
    const raw = view.nodeDOM(pos);
    const el = raw instanceof HTMLElement ? raw : raw?.parentElement;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const before = existingOffsetBefore(pos);
    const inside = existingOffsetInside(pos, pos + node.nodeSize);
    const top = toUnscaledY(rect.top, rootTop, scale) - before;
    const bottom = toUnscaledY(rect.bottom, rootTop, scale) - before - inside;
    return { top, bottom, el };
  };

  const pushBreakBefore = (pos: number, targetTop: number, kind: 'block' | 'manual', blockIndex?: number) => {
    pageIndex += 1;
    const destTop = geo.pageContentTop(pageIndex);
    const height = Math.max(0, destTop - targetTop);
    breaks.push({ pos, height, pageIndex, kind, blockIndex });
    virtualAdded += height;
  };

  const handleTextblockLines = (node: PmNode, startPos: number, blockIndex?: number) => {
    const bounds = getBlockBounds(startPos, node);
    if (!bounds) return;

    const effTop = bounds.top + virtualAdded;
    const effBottom = bounds.bottom + virtualAdded;
    const blockH = Math.max(0, bounds.bottom - bounds.top);

    if (effBottom <= geo.pageContentBottom(pageIndex) + 1) {
      maxBottomY = Math.max(maxBottomY, effBottom);
      return;
    }

    // Empty or single-line textblock that doesn't fit pushes cleanly before the block.
    if (node.content.size <= 1) {
      if (effTop > geo.pageContentTop(pageIndex) + 2) {
        pushBreakBefore(startPos, effTop, 'block', blockIndex);
      }
      maxBottomY = Math.max(maxBottomY, bounds.bottom + virtualAdded);
      return;
    }

    const contentStart = startPos + 1;
    const contentEnd = startPos + node.nodeSize - 1;
    let searchLo = contentStart;

    // Split across as many pages as this single textblock spans (handles 2+ page paragraphs cleanly).
    for (let guard = 0; guard < 60 && searchLo < contentEnd; guard++) {
      const cutoff = geo.pageContentBottom(pageIndex);
      let endBottom: number;
      try {
        endBottom = naturalBottomAt(contentEnd) + virtualAdded;
      } catch {
        break;
      }
      if (endBottom <= cutoff + 1) {
        maxBottomY = Math.max(maxBottomY, endBottom);
        break;
      }

      // Binary search for the first position whose visual line bottom crosses pageContentBottom.
      let lo = searchLo;
      let hi = contentEnd;
      let overflowPos = contentEnd;
      let failed = false;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        try {
          if (naturalBottomAt(mid) + virtualAdded > cutoff + 1) {
            overflowPos = mid;
            hi = mid - 1;
          } else {
            lo = mid + 1;
          }
        } catch {
          failed = true;
          break;
        }
      }
      if (failed) break;

      // Step backward to the exact start of that visual line (same top within 2px tolerance).
      let lineStartPos = overflowPos;
      try {
        const lineTop = naturalTopAt(overflowPos);
        while (lineStartPos > searchLo) {
          const prevTop = naturalTopAt(lineStartPos - 1);
          if (Math.abs(prevTop - lineTop) <= 2) {
            lineStartPos -= 1;
          } else {
            break;
          }
        }
      } catch {
        // Keep overflowPos as fallback line start.
      }

      if (lineStartPos <= contentStart) {
        // Very first line overflows — push the whole block if not already at top of page.
        if (effTop > geo.pageContentTop(pageIndex) + 2) {
          pushBreakBefore(startPos, effTop, 'block', blockIndex);
          searchLo = contentStart + 1;
          continue;
        }
        // Infinite-loop guard if a single line is somehow taller than usableContentHeight.
        if (blockH > geo.usableContentHeight) {
          while (bounds.bottom + virtualAdded > geo.pageContentBottom(pageIndex) + 1) pageIndex += 1;
        }
        maxBottomY = Math.max(maxBottomY, bounds.bottom + virtualAdded);
        break;
      }

      // Compute exact spacer height so lineStartPos lands pixel-for-pixel at next page's content top.
      let prevLineBottom = cutoff;
      let lineStartEffTop = cutoff;
      try {
        prevLineBottom = naturalBottomAt(lineStartPos - 1) + virtualAdded;
        lineStartEffTop = naturalTopAt(lineStartPos) + virtualAdded;
      } catch {
        // Fallback to cutoff.
      }
      const gapToBottom = Math.max(0, cutoff - prevLineBottom);
      const nextContentTop = geo.pageContentTop(pageIndex + 1);
      const spacerH = Math.max(
        0,
        lineStartEffTop <= nextContentTop ? nextContentTop - lineStartEffTop : gapToBottom + geo.interPageSpacerHeight,
      );

      pageIndex += 1;
      breaks.push({ pos: lineStartPos, height: spacerH, pageIndex, kind: 'line' });
      virtualAdded += spacerH;
      searchLo = Math.min(contentEnd, lineStartPos + 1);

      try {
        maxBottomY = Math.max(maxBottomY, naturalBottomAt(contentEnd) + virtualAdded);
      } catch {
        maxBottomY = Math.max(maxBottomY, bounds.bottom + virtualAdded);
      }
    }
  };

  const handleTable = (tableNode: PmNode, tablePos: number, blockIndex: number) => {
    const bounds = getBlockBounds(tablePos, tableNode);
    if (!bounds) return;

    const effTop = bounds.top + virtualAdded;
    const effBottom = bounds.bottom + virtualAdded;
    const tableH = Math.max(0, bounds.bottom - bounds.top);

    if (effBottom <= geo.pageContentBottom(pageIndex) + 1) {
      maxBottomY = Math.max(maxBottomY, effBottom);
      return;
    }

    // Fitting multi-row table: move the whole table cleanly onto the next page (zero split/border artifacts).
    if (tableH <= geo.usableContentHeight && effTop > geo.pageContentTop(pageIndex) + 2) {
      pushBreakBefore(tablePos, effTop, 'block', blockIndex);
      maxBottomY = Math.max(maxBottomY, bounds.bottom + virtualAdded);
      return;
    }

    // Oversized table (> 1 full page): HTML <tbody> forbids non-<tr> widgets, so we apply padding-top via
    // Decoration.node onto each crossing row's cells to guarantee zero text ever overlaps the grey page gap.
    let cumulativeTableShift = 0;
    tableNode.forEach((rowNode, rowRelOffset) => {
      const rowPos = tablePos + 1 + rowRelOffset;
      const rowBounds = getBlockBounds(rowPos, rowNode);
      if (!rowBounds) return;

      const existingRowPad = existingCellPadInside(rowPos, rowPos + rowNode.nodeSize);
      const rowEffTop = rowBounds.top + virtualAdded + cumulativeTableShift;
      const rowEffBottom = rowBounds.bottom - existingRowPad + virtualAdded + cumulativeTableShift;
      const cutoff = geo.pageContentBottom(pageIndex);

      if (rowEffBottom > cutoff + 1 && rowEffTop > geo.pageContentTop(pageIndex) + 2) {
        pageIndex += 1;
        const padTop = Math.max(0, geo.pageContentTop(pageIndex) - rowEffTop);
        rowNode.forEach((cellNode, cellRelOffset) => {
          const cellPos = rowPos + 1 + cellRelOffset;
          if (cellNode.type.name === 'tableCell' || cellNode.type.name === 'tableHeader') {
            tableCellPads.push({ pos: cellPos, padTopPx: padTop, pageIndex });
          }
        });
        cumulativeTableShift += padTop;
      }

      maxBottomY = Math.max(maxBottomY, rowBounds.bottom - existingRowPad + virtualAdded + cumulativeTableShift);
    });
    virtualAdded += cumulativeTableShift;
  };

  const walkBlock = (node: PmNode, pos: number, topLevelIndex?: number, nextTopLevelNode?: { node: PmNode; pos: number }) => {
    const typeName = node.type.name;

    // 1. Manual Page Break / Section Break node
    if (typeName === 'pageBreak' || typeName === 'sectionBreak') {
      const bounds = getBlockBounds(pos, node);
      if (bounds) {
        const effBottom = bounds.bottom + virtualAdded;
        while (bounds.top + virtualAdded > geo.pageContentBottom(pageIndex) + 1 && pageIndex < 200) {
          pageIndex += 1;
        }
        const gapToBottom = Math.max(0, geo.pageContentBottom(pageIndex) - effBottom);
        const spacerH = gapToBottom + geo.interPageSpacerHeight;
        if (nextTopLevelNode) {
          pageIndex += 1;
          breaks.push({ pos: pos + node.nodeSize, height: spacerH, pageIndex, kind: 'manual' });
          virtualAdded += spacerH;
        }
        maxBottomY = Math.max(maxBottomY, effBottom);
      }
      return;
    }

    // 2. Orphan heading protection (keep heading with at least 1 line / 24px of the following block)
    if (typeName === 'heading') {
      const bounds = getBlockBounds(pos, node);
      if (!bounds) return;
      const effTop = bounds.top + virtualAdded;
      const effBottom = bounds.bottom + virtualAdded;
      const cutoff = geo.pageContentBottom(pageIndex);

      let nextMinH = 0;
      if (nextTopLevelNode) {
        const nb = getBlockBounds(nextTopLevelNode.pos, nextTopLevelNode.node);
        nextMinH = nb ? Math.min(ORPHAN_NEXT_LINE_MIN_PX, Math.max(0, nb.bottom - nb.top)) : ORPHAN_NEXT_LINE_MIN_PX;
      }

      if (effBottom + nextMinH > cutoff + 1 && effTop > geo.pageContentTop(pageIndex) + 2) {
        pushBreakBefore(pos, effTop, 'block', topLevelIndex);
      }
      maxBottomY = Math.max(maxBottomY, bounds.bottom + virtualAdded);
      return;
    }

    // 3. Tables
    if (typeName === 'table') {
      handleTable(node, pos, topLevelIndex ?? 0);
      return;
    }

    // 4. Nested text containers (lists, list items, task items, blockquotes)
    if (CONTAINER_TYPES.has(typeName)) {
      const bounds = getBlockBounds(pos, node);
      if (!bounds) return;
      if (bounds.bottom + virtualAdded <= geo.pageContentBottom(pageIndex) + 1) {
        maxBottomY = Math.max(maxBottomY, bounds.bottom + virtualAdded);
        return;
      }
      node.forEach((child, relOffset) => {
        walkBlock(child, pos + 1 + relOffset);
      });
      return;
    }

    // 5. Textblocks eligible for line-level splitting
    if (LINE_TEXTBLOCK_TYPES.has(typeName)) {
      handleTextblockLines(node, pos, topLevelIndex);
      return;
    }

    // 6. Indivisible blocks (images, charts, callouts, embeds, math, TOC, text boxes, columns, toggles)
    const bounds = getBlockBounds(pos, node);
    if (!bounds) return;
    const effTop = bounds.top + virtualAdded;
    const effBottom = bounds.bottom + virtualAdded;
    const blockH = Math.max(0, bounds.bottom - bounds.top);

    if (effBottom > geo.pageContentBottom(pageIndex) + 1) {
      if (INDIVISIBLE_TYPES.has(typeName) && blockH <= geo.usableContentHeight && effTop > geo.pageContentTop(pageIndex) + 2) {
        pushBreakBefore(pos, effTop, 'block', topLevelIndex);
      } else {
        // Infinite-loop guard for blocks taller than one usable page height:
        // start at top of a fresh page if not already there, then advance past its full bottom.
        if (effTop > geo.pageContentTop(pageIndex) + 2 && blockH > geo.usableContentHeight) {
          pushBreakBefore(pos, effTop, 'block', topLevelIndex);
        }
        while (bounds.bottom + virtualAdded > geo.pageContentBottom(pageIndex) + 1 && pageIndex < 200) {
          pageIndex += 1;
        }
      }
    }

    maxBottomY = Math.max(maxBottomY, bounds.bottom + virtualAdded);
  };

  // Walk all top-level blocks in document order.
  const topBlocks: Array<{ node: PmNode; pos: number }> = [];
  doc.forEach((node, offset) => {
    topBlocks.push({ node, pos: offset });
  });

  for (let i = 0; i < topBlocks.length; i++) {
    walkBlock(topBlocks[i].node, topBlocks[i].pos, i, topBlocks[i + 1]);
  }

  return { breaks, tableCellPads, totalPages: Math.max(1, pageIndex + 1) };
}

export function getActivePageFromSelection(view: EditorView, geo: PageGeometry, totalPages: number): number {
  if (view.isDestroyed || !view.dom.isConnected) return 1;
  try {
    const pos = view.state.selection.$from.pos;
    const coords = view.coordsAtPos(pos);
    const rootTop = view.dom.getBoundingClientRect().top;
    const relY = Math.max(0, toUnscaledY(coords.top, rootTop, geo.scale));
    return Math.max(1, Math.min(totalPages, Math.floor(relY / geo.stridePx) + 1));
  } catch {
    return 1;
  }
}

export function createPaginationPlugin(callbacks: PaginationCallbacks): Plugin<PaginationPluginState> {
  return new Plugin<PaginationPluginState>({
    key: paginationPluginKey,

    state: {
      init: () => ({
        breaks: [],
        tableCellPads: [],
        totalPages: 1,
        decorations: DecorationSet.empty,
        forceTick: 0,
      }),
      apply: (tr, value) => {
        const meta = tr.getMeta(paginationPluginKey) as Partial<PaginationPluginState> | { force?: boolean } | undefined;
        if (meta && 'decorations' in meta && meta.decorations && meta.breaks && meta.tableCellPads && typeof meta.totalPages === 'number') {
          return {
            breaks: meta.breaks,
            tableCellPads: meta.tableCellPads,
            totalPages: meta.totalPages,
            decorations: meta.decorations,
            forceTick: value.forceTick,
          };
        }
        if (meta && 'force' in meta && meta.force) {
          return {
            ...value,
            forceTick: value.forceTick + 1,
          };
        }
        if (tr.docChanged) {
          return {
            ...value,
            decorations: value.decorations.map(tr.mapping, tr.doc),
          };
        }
        return value;
      },
    },

    props: {
      decorations(state) {
        return paginationPluginKey.getState(state)?.decorations ?? DecorationSet.empty;
      },
    },

    view(editorView) {
      // Keep scheduling state strictly scoped per plugin view mount! Tiptap's PureEditorContent calls
      // editor.registerPlugin(mobileEnterPlugin) on mount, which destroys and re-creates plugin views
      // on the same Plugin instance — closure-scoped rafId outside view() stayed non-null and froze pagination.
      let destroyed = false;
      let rafId: number | null = null;
      let throttleTimer: number | null = null;
      let lastRunTs = 0;

      const execute = (view: EditorView, force: boolean) => {
        rafId = null;
        if (destroyed || view.isDestroyed || !view.dom.isConnected) return;
        lastRunTs = performance.now();

        const geo = callbacks.getGeometry();
        const result = computePaginationLayout(view, geo);
        if (!result) return;

        const prevState = paginationPluginKey.getState(view.state);
        const shouldDispatch = force || statesDiffer(prevState, result.breaks, result.tableCellPads, result.totalPages);

        const activePage = getActivePageFromSelection(view, geo, result.totalPages);
        callbacks.onMetricsChange?.(result.totalPages, activePage);

        if (!shouldDispatch) return;

        const prevPages = prevState?.totalPages ?? 1;
        const scroller = view.dom.closest('main');
        const savedScrollTop = scroller?.scrollTop ?? 0;

        const nextState: PaginationPluginState = {
          breaks: result.breaks,
          tableCellPads: result.tableCellPads,
          totalPages: result.totalPages,
          decorations: buildDecorations(view.state.doc, result.breaks, result.tableCellPads, geo.enabled),
          forceTick: prevState?.forceTick ?? 0,
        };

        const tr = view.state.tr.setMeta(paginationPluginKey, nextState).setMeta('addToHistory', false);
        view.dispatch(tr);

        // Preserve scroll position and gently reveal the active caret if a new page pushed it past the viewport fold.
        if (scroller) {
          scroller.scrollTop = savedScrollTop;
          if (result.totalPages > prevPages && view.hasFocus()) {
            window.requestAnimationFrame(() => {
              if (destroyed || view.isDestroyed) return;
              try {
                const coords = view.coordsAtPos(view.state.selection.$from.pos);
                const scRect = scroller.getBoundingClientRect();
                if (coords.bottom > scRect.bottom - 40) {
                  scroller.scrollTop += coords.bottom - scRect.bottom + 84;
                }
              } catch {
                // Ignore transient coordinate lookups during teardown.
              }
            });
          }
        }
      };

      const schedule = (view: EditorView, immediate = false, force = false) => {
        if (destroyed || view.isDestroyed) return;
        const pages = paginationPluginKey.getState(view.state)?.totalPages ?? 1;
        const shouldThrottle = !immediate && pages > LARGE_DOC_PAGE_THRESHOLD;

        if (shouldThrottle) {
          const elapsed = performance.now() - lastRunTs;
          if (elapsed < RAPID_TYPING_THROTTLE_MS) {
            if (throttleTimer !== null) return;
            throttleTimer = window.setTimeout(() => {
              throttleTimer = null;
              if (!destroyed && !view.isDestroyed && rafId === null) {
                rafId = window.requestAnimationFrame(() => execute(view, force));
              }
            }, RAPID_TYPING_THROTTLE_MS - elapsed);
            return;
          }
        }

        if (rafId !== null) return;
        rafId = window.requestAnimationFrame(() => execute(view, force));
      };

      schedule(editorView, true, true);
      const mountTimer = window.setTimeout(() => {
        if (!destroyed && !editorView.isDestroyed) schedule(editorView, true, true);
      }, 100);

      const onImageLoad = (e: Event) => {
        if ((e.target as HTMLElement | null)?.tagName === 'IMG') {
          schedule(editorView, true, false);
        }
      };
      const onToggle = () => schedule(editorView, true, false);
      const onResize = () => schedule(editorView, false, false);

      editorView.dom.addEventListener('load', onImageLoad, true);
      editorView.dom.addEventListener('toggle', onToggle, true);
      window.addEventListener('resize', onResize);

      let ro: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => schedule(editorView, false, false));
        ro.observe(editorView.dom);
      }

      if (typeof document !== 'undefined' && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (!destroyed && !editorView.isDestroyed) schedule(editorView, true, true);
        });
      }

      return {
        update(view, prevState) {
          const nextSt = paginationPluginKey.getState(view.state);
          const prevSt = paginationPluginKey.getState(prevState);

          if (nextSt?.forceTick !== prevSt?.forceTick) {
            schedule(view, true, true);
            return;
          }
          if (!view.state.doc.eq(prevState.doc)) {
            const isStructureStep = Math.abs(view.state.doc.content.size - prevState.doc.content.size) > 4;
            schedule(view, isStructureStep, false);
            return;
          }
          if (!view.state.selection.eq(prevState.selection)) {
            const geo = callbacks.getGeometry();
            const total = nextSt?.totalPages ?? 1;
            const active = getActivePageFromSelection(view, geo, total);
            callbacks.onMetricsChange?.(total, active);
          }
        },
        destroy() {
          destroyed = true;
          window.clearTimeout(mountTimer);
          if (throttleTimer !== null) {
            window.clearTimeout(throttleTimer);
            throttleTimer = null;
          }
          if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
          editorView.dom.removeEventListener('load', onImageLoad, true);
          editorView.dom.removeEventListener('toggle', onToggle, true);
          window.removeEventListener('resize', onResize);
          ro?.disconnect();
        },
      };
    },
  });
}

export const PaginationExtension = Extension.create<PaginationCallbacks>({
  name: 'slatePagination',

  addOptions() {
    return {
      getGeometry: () => ({
        enabled: false,
        pageWidthPx: 794,
        pageHeightPx: 1123,
        rawMarginTopPx: 40,
        rawMarginBottomPx: 40,
        marginTopPx: 40,
        marginBottomPx: 40,
        marginLeftPx: 56,
        marginRightPx: 56,
        pageGapPx: 24,
        stridePx: 1147,
        usableContentHeight: 1043,
        interPageSpacerHeight: 104,
        scale: 1,
        pageContentTop: (p: number) => p * 1147 + 40,
        pageContentBottom: (p: number) => p * 1147 + 1083,
        pageSheetTop: (p: number) => p * 1147,
        totalCanvasHeight: (n: number) => Math.max(1, n) * 1123 + Math.max(0, n - 1) * 24,
      }),
    };
  },

  addCommands() {
    return {
      recomputePagination:
        () =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            dispatch(tr.setMeta(paginationPluginKey, { force: true }).setMeta('addToHistory', false));
          }
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [createPaginationPlugin(this.options)];
  },
});

/**
 * Returns editor HTML with `<div data-type="page-break" data-auto-break="true">` markers injected at
 * top-level block break positions so PDF and DOCX exports align cleanly without mutating the live document.
 */
export function getHtmlWithAutoPageBreaks(editor: Editor | null): string {
  if (!editor || editor.isDestroyed) return '';
  const html = editor.getHTML();
  const st = paginationPluginKey.getState(editor.state);
  if (!st || st.breaks.length === 0 || typeof DOMParser === 'undefined') return html;

  const autoBlockIndices = st.breaks
    .filter((b) => b.kind === 'block' && typeof b.blockIndex === 'number' && b.blockIndex > 0)
    .map((b) => b.blockIndex as number)
    .sort((a, b) => b - a);

  if (autoBlockIndices.length === 0) return html;

  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const children = Array.from(parsed.body.children);
  const seen = new Set<number>();

  for (const idx of autoBlockIndices) {
    if (seen.has(idx) || idx >= children.length) continue;
    seen.add(idx);
    const target = children[idx];
    const prev = children[idx - 1];
    if (prev?.getAttribute('data-type') === 'page-break') continue;
    const marker = parsed.createElement('div');
    marker.setAttribute('data-type', 'page-break');
    marker.setAttribute('data-auto-break', 'true');
    marker.className = 'page-break';
    parsed.body.insertBefore(marker, target);
  }

  return parsed.body.innerHTML;
}
