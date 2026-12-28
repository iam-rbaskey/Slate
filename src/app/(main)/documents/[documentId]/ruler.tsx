import { useEffect, useRef, useState } from 'react';
import { FaCaretDown, FaCaretUp } from 'react-icons/fa';

import { editorMargin, editorRulerMarkers, editorRulerMarkersMargin } from '@/config/editor';
import { type TabStopAlign, getPageDimensions } from '@/types/page-settings';

import { useDocument } from './document-context';

const markers = Array.from({ length: editorRulerMarkers }, (_, i) => i);

const TAB_GLYPHS: Record<TabStopAlign, string> = {
  left: '∟',
  center: '⊥',
  right: '┘',
  decimal: '⊥·',
};

export const Ruler = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { leftMargin, rightMargin, setLeftMargin, setRightMargin, pageSettings, updatePageSettings, zoom } = useDocument();
  const { width: pageWidth } = getPageDimensions(pageSettings);

  const scale = zoom / 100;
  const scaledWidth = pageWidth * scale;

  const [draggingSide, setDraggingSide] = useState<'left' | 'right' | 'hanging' | null>(null);
  const [tabAlignMode, setTabAlignMode] = useState<TabStopAlign>('left');

  const leftMarginRef = useRef(leftMargin);
  const rightMarginRef = useRef(rightMargin);
  const scaleRef = useRef(scale);
  leftMarginRef.current = leftMargin;
  rightMarginRef.current = rightMargin;
  scaleRef.current = scale;

  useEffect(() => {
    if (!draggingSide) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      // Convert screen pixels back to unscaled document pixels so dragging works at any zoom.
      const relativeX = (e.clientX - containerRect.left) / scaleRef.current;
      const rawPosition = Math.max(0, Math.min(pageWidth, relativeX));

      if (draggingSide === 'left') {
        const maxLeftPosition = pageWidth - rightMarginRef.current - editorRulerMarkersMargin;
        setLeftMargin(Math.round(Math.min(rawPosition, maxLeftPosition)));
      } else if (draggingSide === 'right') {
        const maxRightPosition = pageWidth - (leftMarginRef.current + editorRulerMarkersMargin);
        const newRightPosition = Math.max(pageWidth - rawPosition, 0);
        setRightMargin(Math.round(Math.min(newRightPosition, maxRightPosition)));
      } else if (draggingSide === 'hanging') {
        const indent = Math.max(0, Math.min(180, Math.round(rawPosition - leftMarginRef.current)));
        updatePageSettings({ hangingIndent: indent });
      }
    };

    const handlePointerUp = () => setDraggingSide(null);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingSide, pageWidth, setLeftMargin, setRightMargin, updatePageSettings]);

  const maxLeft = pageWidth - rightMargin - editorRulerMarkersMargin;
  const maxRight = pageWidth - leftMargin - editorRulerMarkersMargin;

  const handleRulerDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pos = Math.round(Math.max(0, Math.min(pageWidth, (e.clientX - rect.left) / scale)));
    const next = [...pageSettings.tabStops, { id: `tab-${Date.now()}`, position: pos, align: tabAlignMode }].sort(
      (a, b) => a.position - b.position,
    );
    updatePageSettings({ tabStops: next });
  };

  return (
    <div
      className="relative mx-auto flex h-7 shrink-0 select-none items-end border-b border-gray-300 dark:border-slate-700 print:hidden"
      style={{ width: `${scaledWidth}px` }}
    >
      {/* Cycle active tab-stop alignment */}
      <button
        type="button"
        title={`Double-click ruler to add ${tabAlignMode} tab stop (click to switch type)`}
        onClick={() => {
          const order: TabStopAlign[] = ['left', 'center', 'right', 'decimal'];
          setTabAlignMode(order[(order.indexOf(tabAlignMode) + 1) % order.length]);
        }}
        className="absolute -left-7 bottom-0.5 flex size-6 items-center justify-center rounded border bg-white text-xs font-bold text-slate-600 hover:bg-slate-100"
      >
        {TAB_GLYPHS[tabAlignMode]}
      </button>

      <div ref={containerRef} onDoubleClick={handleRulerDoubleClick} className="relative size-full cursor-crosshair">
        <Marker
          position={leftMargin * scale}
          valueNow={leftMargin}
          maxPosition={maxLeft}
          label="Left margin"
          isLeft
          isDragging={draggingSide === 'left'}
          onPointerDown={() => setDraggingSide('left')}
          onDoubleClick={() => setLeftMargin(Math.min(editorMargin, maxLeft))}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 1;
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              setLeftMargin(Math.min(leftMargin + step, maxLeft));
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setLeftMargin(Math.max(leftMargin - step, 0));
            }
          }}
        />

        {/* Hanging indent marker */}
        <div
          role="slider"
          tabIndex={0}
          title="Hanging indent (drag right)"
          aria-label="Hanging indent"
          aria-valuemin={0}
          aria-valuemax={180}
          aria-valuenow={pageSettings.hangingIndent}
          style={{ left: `${(leftMargin + pageSettings.hangingIndent) * scale}px` }}
          onPointerDown={(e) => {
            e.stopPropagation();
            setDraggingSide('hanging');
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            updatePageSettings({ hangingIndent: 0 });
          }}
          className="absolute bottom-0 z-[6] -ml-1.5 cursor-ew-resize text-indigo-500"
        >
          <FaCaretUp className="size-3.5" />
        </div>

        <Marker
          position={rightMargin * scale}
          valueNow={rightMargin}
          maxPosition={maxRight}
          label="Right margin"
          isLeft={false}
          isDragging={draggingSide === 'right'}
          onPointerDown={() => setDraggingSide('right')}
          onDoubleClick={() => setRightMargin(Math.min(editorMargin, maxRight))}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 1;
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              setRightMargin(Math.min(rightMargin + step, maxRight));
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              setRightMargin(Math.max(rightMargin - step, 0));
            }
          }}
        />

        {/* Placed Tab Stops */}
        {pageSettings.tabStops.map((stop) => (
          <button
            key={stop.id}
            type="button"
            title={`${stop.align} tab stop at ${stop.position}px (click to remove)`}
            onClick={(e) => {
              e.stopPropagation();
              updatePageSettings({ tabStops: pageSettings.tabStops.filter((t) => t.id !== stop.id) });
            }}
            style={{ left: `${stop.position * scale}px` }}
            className="absolute bottom-0 z-[6] -translate-x-1/2 rounded bg-white/80 px-0.5 text-[11px] font-bold text-indigo-700 hover:bg-rose-100 hover:text-rose-700"
          >
            {TAB_GLYPHS[stop.align]}
          </button>
        ))}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-full overflow-hidden">
          <div className="relative h-full" style={{ width: `${scaledWidth}px` }}>
            {markers.map((marker) => {
              const position = ((marker * pageWidth) / (editorRulerMarkers - 1)) * scale;

              return (
                <div key={marker} className="absolute bottom-0" style={{ left: `${position}px` }}>
                  {marker % 10 === 0 && (
                    <>
                      <div className="absolute bottom-0 h-2 w-px bg-neutral-500" />
                      <span className="absolute bottom-2.5 -translate-x-1/2 transform text-[11px] text-neutral-500">{marker / 10 + 1}</span>
                    </>
                  )}
                  {marker % 5 === 0 && marker % 10 !== 0 && <div className="absolute bottom-0 h-1.5 w-px bg-neutral-500" />}
                  {marker % 5 !== 0 && scale >= 0.7 && <div className="absolute bottom-0 h-1 w-px bg-neutral-500" />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const VerticalRuler = ({ height, scale = 1 }: { height: number; scale?: number }) => {
  const scaledHeight = height * scale;
  const inchPx = 96 * scale;
  const inches = Math.max(1, Math.floor(height / 96));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden w-6 shrink-0 select-none flex-col items-end border-r border-slate-300 bg-slate-50/80 pr-0.5 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 lg:flex print:hidden"
      style={{ height: `${scaledHeight}px` }}
    >
      {Array.from({ length: inches }, (_, i) => (
        <div
          key={i}
          className="flex w-full shrink-0 flex-col justify-between border-t border-slate-300/70"
          style={{ height: `${inchPx}px` }}
        >
          <span className="pl-1 pt-0.5">{i + 1}</span>
        </div>
      ))}
    </div>
  );
};

interface MarkerProps {
  position: number;
  valueNow: number;
  maxPosition: number;
  label: string;
  isLeft: boolean;
  isDragging: boolean;
  onPointerDown: () => void;
  onDoubleClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}

const Marker = ({ isDragging, isLeft, label, maxPosition, onDoubleClick, onKeyDown, onPointerDown, position, valueNow }: MarkerProps) => {
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(maxPosition)}
      aria-valuenow={Math.round(valueNow)}
      className="group absolute top-0 z-[5] -ml-2 h-full w-4 cursor-ew-resize touch-none rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      style={{ [isLeft ? 'left' : 'right']: `${position}px` }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onPointerDown();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClick();
      }}
      onKeyDown={onKeyDown}
    >
      <FaCaretDown className="absolute left-1/2 top-0 h-full -translate-x-1/2 transform fill-blue-500" />
      <div
        className="absolute left-1/2 top-4 h-screen w-px -translate-x-1/2 scale-x-50 transform bg-blue-500"
        style={{ display: isDragging ? 'block' : 'none' }}
      />
    </div>
  );
};
