import { Extension } from '@tiptap/core';
import { TableRow } from '@tiptap/extension-table';
import { Plugin, PluginKey } from '@tiptap/pm/state';

const MIN_ROW_HEIGHT = 28;
const MAX_ROW_HEIGHT = 900;
const EDGE_HIT_ZONE_PX = 6;

/**
 * Extends TableRow with a persistent `rowHeight` attribute so Y-axis resizing
 * survives saves, reloads, and version history restores.
 */
export const CustomTableRow = TableRow.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      rowHeight: {
        default: null,
        parseHTML: (el: HTMLElement) => {
          const attr = Number.parseFloat(el.getAttribute('data-row-height') || el.style.height || '');
          return Number.isFinite(attr) && attr >= MIN_ROW_HEIGHT ? Math.round(attr) : null;
        },
        renderHTML: (attrs: Record<string, unknown>) => {
          const height = attrs.rowHeight as number | null;
          if (!height || height < MIN_ROW_HEIGHT) return {};
          return {
            'data-row-height': String(height),
            style: `height: ${height}px`,
          };
        },
      },
    };
  },
});

function getCanvasScale(el: HTMLElement): number {
  let cursor: HTMLElement | null = el;
  while (cursor) {
    const transform = window.getComputedStyle(cursor).transform;
    if (transform && transform !== 'none') {
      const match = transform.match(/matrix\(([^,]+)/);
      if (match) {
        const scale = Number.parseFloat(match[1]);
        if (Number.isFinite(scale) && scale > 0) return scale;
      }
    }
    cursor = cursor.parentElement;
  }
  return 1;
}

function findRowNearBottomEdge(target: EventTarget | null, clientY: number): HTMLTableRowElement | null {
  if (!(target instanceof HTMLElement)) return null;
  const cell = target.closest('td, th');
  if (!cell) return null;
  const row = cell.closest('tr');
  if (!(row instanceof HTMLTableRowElement)) return null;

  const rect = row.getBoundingClientRect();
  if (Math.abs(rect.bottom - clientY) <= EDGE_HIT_ZONE_PX) {
    return row;
  }
  return null;
}

/**
 * Adds interactive vertical (Y-axis) row-height dragging to tables,
 * accounting for canvas zoom and committing the final height into ProseMirror history.
 */
export const TableRowResizeExtension = Extension.create({
  name: 'tableRowResize',

  addProseMirrorPlugins() {
    let dragging = false;

    return [
      new Plugin({
        key: new PluginKey('tableRowResize'),
        props: {
          handleDOMEvents: {
            mousemove(view, event) {
              if (dragging) return false;
              const hitRow = findRowNearBottomEdge(event.target, event.clientY);
              if (hitRow) {
                view.dom.style.cursor = 'row-resize';
              } else if (view.dom.style.cursor === 'row-resize') {
                view.dom.style.cursor = '';
              }
              return false;
            },
            mouseleave(view) {
              if (!dragging && view.dom.style.cursor === 'row-resize') {
                view.dom.style.cursor = '';
              }
              return false;
            },
            mousedown(view, event) {
              if (event.button !== 0) return false;
              const row = findRowNearBottomEdge(event.target, event.clientY);
              if (!row) return false;

              event.preventDefault();
              event.stopPropagation();

              dragging = true;
              const scale = getCanvasScale(view.dom);
              const startY = event.clientY;
              const startHeight = row.getBoundingClientRect().height / scale;
              let currentHeight = Math.max(MIN_ROW_HEIGHT, Math.round(startHeight));

              const guide = document.createElement('div');
              guide.style.position = 'fixed';
              guide.style.left = `${row.getBoundingClientRect().left}px`;
              guide.style.width = `${row.getBoundingClientRect().width}px`;
              guide.style.top = `${event.clientY}px`;
              guide.style.height = '2px';
              guide.style.backgroundColor = '#7272AB';
              guide.style.pointerEvents = 'none';
              guide.style.zIndex = '60';
              document.body.appendChild(guide);

              document.body.style.cursor = 'row-resize';
              document.body.style.userSelect = 'none';

              const onMouseMove = (moveEvent: MouseEvent) => {
                const deltaY = (moveEvent.clientY - startY) / scale;
                currentHeight = Math.max(MIN_ROW_HEIGHT, Math.min(MAX_ROW_HEIGHT, Math.round(startHeight + deltaY)));
                row.style.height = `${currentHeight}px`;
                guide.style.top = `${row.getBoundingClientRect().bottom}px`;
              };

              const onMouseUp = () => {
                dragging = false;
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
                guide.remove();
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
                view.dom.style.cursor = '';

                // Locate the ProseMirror tableRow position and persist rowHeight.
                try {
                  const firstCell = row.cells[0];
                  if (!firstCell) return;
                  const cellPos = view.posAtDOM(firstCell, 0);
                  const $pos = view.state.doc.resolve(cellPos);
                  for (let d = $pos.depth; d > 0; d--) {
                    const node = $pos.node(d);
                    if (node.type.name === 'tableRow') {
                      const rowPos = $pos.before(d);
                      view.dispatch(
                        view.state.tr.setNodeMarkup(rowPos, undefined, {
                          ...node.attrs,
                          rowHeight: currentHeight,
                        }),
                      );
                      break;
                    }
                  }
                } catch {
                  // Ignore if DOM node unmounted during drag.
                }
              };

              document.addEventListener('mousemove', onMouseMove);
              document.addEventListener('mouseup', onMouseUp);
              return true;
            },
          },
        },
      }),
    ];
  },
});
