'use client';

import { useEffect, useRef, useState } from 'react';

import { editorMargin, editorRulerMarkersMargin } from '@/config/editor';
import { DEFAULT_PAGE_GAP_PX, computePageGeometry } from '@/lib/pagination-geometry';
import { type TabStopAlign } from '@/types/page-settings';

import { useDocument } from './document-context';

export type RulerUnit = 'in' | 'cm' | 'px';

const TAB_GLYPHS: Record<TabStopAlign, string> = {
  left: '∟',
  center: '⊥',
  right: '┘',
  decimal: '⊥·',
};

const UNIT_PX: Record<RulerUnit, number> = {
  in: 96,
  cm: 96 / 2.54,
  px: 100,
};

function formatRulerValue(px: number, unit: RulerUnit): string {
  if (unit === 'in') return `${(px / 96).toFixed(2)} in`;
  if (unit === 'cm') return `${((px / 96) * 2.54).toFixed(2)} cm`;
  return `${Math.round(px)} px`;
}

function getStoredUnit(): RulerUnit {
  if (typeof window === 'undefined') return 'in';
  try {
    const raw = window.localStorage.getItem('slate:ruler-unit');
    if (raw === 'in' || raw === 'cm' || raw === 'px') return raw;
  } catch {
    // ignore
  }
  return 'in';
}

function broadcastUnit(unit: RulerUnit): void {
  try {
    window.localStorage.setItem('slate:ruler-unit', unit);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<RulerUnit>('slate:ruler-unit-change', { detail: unit }));
}

function useRulerUnit(): [RulerUnit, (u: RulerUnit) => void] {
  const [unit, setUnit] = useState<RulerUnit>('in');
  useEffect(() => {
    setUnit(getStoredUnit());
    const handler = (e: Event) => {
      const next = (e as CustomEvent<RulerUnit>).detail;
      if (next === 'in' || next === 'cm' || next === 'px') setUnit(next);
    };
    window.addEventListener('slate:ruler-unit-change', handler);
    return () => window.removeEventListener('slate:ruler-unit-change', handler);
  }, []);
  return [unit, broadcastUnit];
}

export const Ruler = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { leftMargin, rightMargin, setLeftMargin, setRightMargin, pageSettings, updatePageSettings, zoom } = useDocument();
  const { pageWidthPx: pageWidth } = computePageGeometry(pageSettings, leftMargin, rightMargin, zoom);
  const [unit, setUnit] = useRulerUnit();

  const scale = zoom / 100;
  const scaledWidth = pageWidth * scale;
  const majorPx = UNIT_PX[unit];
  const subdivisions = unit === 'in' ? 8 : unit === 'cm' ? 4 : 5;
  const majorCount = Math.ceil(pageWidth / majorPx);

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
        const indent = Math.max(0, Math.min(200, Math.round(rawPosition - leftMarginRef.current)));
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

  const cycleUnit = () => {
    const order: RulerUnit[] = ['in', 'cm', 'px'];
    setUnit(order[(order.indexOf(unit) + 1) % order.length]);
  };

  return (
    <div className="relative mx-auto flex h-6 shrink-0 select-none items-end print:hidden" style={{ width: `${scaledWidth}px` }}>
      {/* Corner intersection control: click to cycle unit (in / cm / px); right-click or small badge for tab align */}
      <div className="absolute -left-7 bottom-0 flex h-6 w-7 items-center justify-center border-b border-r border-[var(--ws-border-strong)] bg-[var(--ws-surface-subtle)]">
        <button
          type="button"
          title={`Unit: ${unit} (click to cycle in / cm / px)`}
          onClick={cycleUnit}
          className="font-mono text-[9.5px] font-semibold uppercase text-[var(--ws-text-secondary)] hover:text-[#7272AB]"
        >
          {unit}
        </button>
      </div>

      {/* Tab stop alignment switcher tucked flush at ruler edge */}
      <button
        type="button"
        title={`Double-click ruler to add ${tabAlignMode} tab stop (click to switch type)`}
        onClick={() => {
          const order: TabStopAlign[] = ['left', 'center', 'right', 'decimal'];
          setTabAlignMode(order[(order.indexOf(tabAlignMode) + 1) % order.length]);
        }}
        className="absolute -left-14 bottom-0 flex h-6 w-6 items-center justify-center rounded-tl-[4px] border-b border-[var(--ws-border-strong)] bg-[var(--ws-surface-subtle)] text-[11px] font-bold text-[var(--ws-text-secondary)] hover:text-[#7272AB]"
      >
        {TAB_GLYPHS[tabAlignMode]}
      </button>

      {/* Architectural flush ruler track directly above page sheet */}
      <div
        ref={containerRef}
        onDoubleClick={handleRulerDoubleClick}
        className="bg-[var(--ws-surface)]/80 relative size-full cursor-crosshair border-b border-[var(--ws-border-strong)]"
      >
        {/* Shaded non-printable margin zones */}
        <div
          aria-hidden="true"
          className="bg-[var(--ws-text)]/[0.07] pointer-events-none absolute inset-y-0 left-0"
          style={{ width: `${leftMargin * scale}px` }}
        />
        <div
          aria-hidden="true"
          className="bg-[var(--ws-text)]/[0.07] pointer-events-none absolute inset-y-0 right-0"
          style={{ width: `${rightMargin * scale}px` }}
        />

        {/* Graduated ticks */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: majorCount + 1 }, (_, m) => {
            const baseX = m * majorPx;
            return (
              <div key={m}>
                {baseX <= pageWidth && (
                  <div className="absolute bottom-0" style={{ left: `${baseX * scale}px` }}>
                    <div className="bg-[var(--ws-text-muted)]/60 h-3.5 w-px" />
                    {m > 0 && baseX < pageWidth - 18 && (
                      <span className="absolute bottom-[10px] -translate-x-1/2 font-mono text-[9.5px] font-medium tabular-nums text-[var(--ws-text-muted)]">
                        {unit === 'px' ? m * 100 : m}
                      </span>
                    )}
                  </div>
                )}
                {Array.from({ length: subdivisions - 1 }, (_, s) => {
                  const subX = baseX + ((s + 1) * majorPx) / subdivisions;
                  if (subX >= pageWidth) return null;
                  const isHalf = subdivisions % 2 === 0 && s + 1 === subdivisions / 2;
                  const isQuarter = subdivisions === 8 && (s + 1 === 2 || s + 1 === 6);
                  const hClass = isHalf
                    ? 'h-2.5 bg-[var(--ws-text-muted)]/50'
                    : isQuarter
                      ? 'h-2 bg-[var(--ws-text-muted)]/40'
                      : 'h-1 bg-[var(--ws-text-muted)]/25';
                  if (!isHalf && scale < 0.65) return null;
                  return <div key={s} className={`absolute bottom-0 w-px ${hClass}`} style={{ left: `${subX * scale}px` }} />;
                })}
              </div>
            );
          })}
        </div>

        {/* Left margin triangle marker */}
        <HorizontalMarginHandle
          position={leftMargin * scale}
          valueNow={leftMargin}
          maxPosition={maxLeft}
          label="Left margin"
          unit={unit}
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
          title={`Hanging indent: ${formatRulerValue(pageSettings.hangingIndent, unit)}`}
          aria-label="Hanging indent"
          aria-valuemin={0}
          aria-valuemax={200}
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
          className="group absolute bottom-0 z-[7] -ml-1.5 flex h-3 w-3 cursor-ew-resize items-end justify-center focus-visible:outline-none"
        >
          <svg width="8" height="6" viewBox="0 0 8 6" className="fill-[#7899D4] transition-transform group-hover:scale-125">
            <path d="M4 0L8 6H0L4 0Z" />
          </svg>
          {draggingSide === 'hanging' && (
            <span className="pointer-events-none absolute -top-6 whitespace-nowrap rounded bg-[#7899D4] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#000000] shadow">
              {formatRulerValue(pageSettings.hangingIndent, unit)}
            </span>
          )}
        </div>

        {/* Right margin triangle marker */}
        <HorizontalMarginHandle
          position={rightMargin * scale}
          valueNow={rightMargin}
          maxPosition={maxRight}
          label="Right margin"
          unit={unit}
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

        {/* Placed tab stops */}
        {pageSettings.tabStops.map((stop) => (
          <button
            key={stop.id}
            type="button"
            title={`${stop.align} tab stop at ${formatRulerValue(stop.position, unit)} (click to remove)`}
            onClick={(e) => {
              e.stopPropagation();
              updatePageSettings({ tabStops: pageSettings.tabStops.filter((t) => t.id !== stop.id) });
            }}
            style={{ left: `${stop.position * scale}px` }}
            className="absolute bottom-0 z-[7] -translate-x-1/2 text-[11px] font-bold leading-none text-[#7899D4] hover:text-[#7272AB]"
          >
            {TAB_GLYPHS[stop.align]}
          </button>
        ))}
      </div>
    </div>
  );
};

export const VerticalRuler = ({
  height,
  scale = 1,
  pageHeightPx,
  pageGapPx = DEFAULT_PAGE_GAP_PX,
  totalPages = 1,
  marginTopPx,
  marginBottomPx,
}: {
  height: number;
  scale?: number;
  pageHeightPx?: number;
  pageGapPx?: number;
  totalPages?: number;
  marginTopPx?: number;
  marginBottomPx?: number;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { pageSettings, updatePageSettings } = useDocument();
  const [unit] = useRulerUnit();
  const [draggingEdge, setDraggingEdge] = useState<'top' | 'bottom' | null>(null);

  const singlePageH = pageHeightPx ?? height;
  const effTop = marginTopPx ?? pageSettings.topMargin;
  const effBottom = marginBottomPx ?? pageSettings.bottomMargin;
  const stride = singlePageH + pageGapPx;
  const pageCount = Math.max(1, totalPages);

  const scaledHeight = height * scale;
  const majorPx = UNIT_PX[unit];
  const subdivisions = unit === 'in' ? 8 : unit === 'cm' ? 4 : 5;
  const majorCount = Math.ceil(height / majorPx);

  const topRef = useRef(pageSettings.topMargin);
  const bottomRef = useRef(pageSettings.bottomMargin);
  const scaleRef = useRef(scale);
  topRef.current = pageSettings.topMargin;
  bottomRef.current = pageSettings.bottomMargin;
  scaleRef.current = scale;

  useEffect(() => {
    if (!draggingEdge) return;

    const handleMove = (e: PointerEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const relativeY = (e.clientY - rect.top) / scaleRef.current;

      if (draggingEdge === 'top') {
        const nextTop = Math.round(Math.max(12, Math.min(240, relativeY)));
        updatePageSettings({ topMargin: nextTop });
      } else if (draggingEdge === 'bottom') {
        const nextBottom = Math.round(Math.max(12, Math.min(240, singlePageH - relativeY)));
        updatePageSettings({ bottomMargin: nextBottom });
      }
    };
    const handleUp = () => setDraggingEdge(null);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [draggingEdge, singlePageH, updatePageSettings]);

  return (
    <div
      ref={containerRef}
      aria-label="Vertical ruler"
      className="bg-[var(--ws-surface)]/80 relative hidden w-6 shrink-0 select-none border-r border-[var(--ws-border-strong)] lg:block print:hidden"
      style={{ height: `${scaledHeight}px` }}
    >
      {/* Per-page shaded top/bottom margins and exact page-gap bands aligned pixel-for-pixel with rendered sheets */}
      {Array.from({ length: pageCount }, (_, i) => {
        const sheetTop = i * stride;
        return (
          <div key={`vr-page-${i}`} aria-hidden="true" className="pointer-events-none">
            <div
              className="bg-[var(--ws-text)]/[0.07] absolute inset-x-0"
              style={{ top: `${sheetTop * scale}px`, height: `${effTop * scale}px` }}
            />
            <div
              className="bg-[var(--ws-text)]/[0.07] absolute inset-x-0"
              style={{ top: `${(sheetTop + singlePageH - effBottom) * scale}px`, height: `${effBottom * scale}px` }}
            />
            {i < pageCount - 1 && (
              <div
                className="absolute inset-x-0 border-y border-[var(--ws-border-strong)] bg-[var(--ws-canvas-bed)]"
                style={{ top: `${(sheetTop + singlePageH) * scale}px`, height: `${pageGapPx * scale}px` }}
              />
            )}
          </div>
        );
      })}

      {/* Graduated Y ticks */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: majorCount + 1 }, (_, m) => {
          const baseY = m * majorPx;
          return (
            <div key={m}>
              {baseY <= height && (
                <div className="absolute right-0" style={{ top: `${baseY * scale}px` }}>
                  <div className="bg-[var(--ws-text-muted)]/60 h-px w-3.5" />
                  {m > 0 && baseY < height - 18 && (
                    <span className="absolute right-2 top-0.5 origin-top-right -rotate-90 font-mono text-[9px] font-medium tabular-nums text-[var(--ws-text-muted)]">
                      {unit === 'px' ? m * 100 : m}
                    </span>
                  )}
                </div>
              )}
              {Array.from({ length: subdivisions - 1 }, (_, s) => {
                const subY = baseY + ((s + 1) * majorPx) / subdivisions;
                if (subY >= height) return null;
                const isHalf = subdivisions % 2 === 0 && s + 1 === subdivisions / 2;
                const isQuarter = subdivisions === 8 && (s + 1 === 2 || s + 1 === 6);
                const wClass = isHalf
                  ? 'w-2.5 bg-[var(--ws-text-muted)]/50'
                  : isQuarter
                    ? 'w-2 bg-[var(--ws-text-muted)]/40'
                    : 'w-1 bg-[var(--ws-text-muted)]/25';
                if (!isHalf && scale < 0.65) return null;
                return <div key={s} className={`absolute right-0 h-px ${wClass}`} style={{ top: `${subY * scale}px` }} />;
              })}
            </div>
          );
        })}
      </div>

      {/* Top margin interactive drag handle */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Top margin"
        aria-valuemin={12}
        aria-valuemax={240}
        aria-valuenow={pageSettings.topMargin}
        title={`Top margin: ${formatRulerValue(pageSettings.topMargin, unit)} (drag to adjust, double-click to reset)`}
        style={{ top: `${pageSettings.topMargin * scale}px` }}
        onPointerDown={(e) => {
          e.stopPropagation();
          setDraggingEdge('top');
        }}
        onDoubleClick={() => updatePageSettings({ topMargin: 48 })}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 2;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            updatePageSettings({ topMargin: Math.min(240, pageSettings.topMargin + step) });
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            updatePageSettings({ topMargin: Math.max(12, pageSettings.topMargin - step) });
          }
        }}
        className="group absolute inset-x-0 z-[7] -mt-1.5 flex h-3 cursor-ns-resize items-center justify-end focus-visible:outline-none"
      >
        <svg width="7" height="10" viewBox="0 0 7 10" className="fill-[#7272AB] transition-transform group-hover:scale-125">
          <path d="M0 0L7 5L0 10V0Z" />
        </svg>
        {draggingEdge === 'top' && (
          <>
            <span className="pointer-events-none fixed left-auto ml-9 whitespace-nowrap rounded bg-[#7272AB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FCFCFC] shadow">
              Top: {formatRulerValue(pageSettings.topMargin, unit)}
            </span>
            <div aria-hidden="true" className="pointer-events-none absolute left-full top-1/2 h-px w-[90vw] bg-[#7272AB]/50" />
          </>
        )}
      </div>

      {/* Bottom margin interactive drag handle */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Bottom margin"
        aria-valuemin={12}
        aria-valuemax={240}
        aria-valuenow={pageSettings.bottomMargin}
        title={`Bottom margin: ${formatRulerValue(pageSettings.bottomMargin, unit)} (drag to adjust, double-click to reset)`}
        style={{ top: `${(singlePageH - pageSettings.bottomMargin) * scale}px` }}
        onPointerDown={(e) => {
          e.stopPropagation();
          setDraggingEdge('bottom');
        }}
        onDoubleClick={() => updatePageSettings({ bottomMargin: 48 })}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 2;
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            updatePageSettings({ bottomMargin: Math.min(240, pageSettings.bottomMargin + step) });
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            updatePageSettings({ bottomMargin: Math.max(12, pageSettings.bottomMargin - step) });
          }
        }}
        className="group absolute inset-x-0 z-[7] -mt-1.5 flex h-3 cursor-ns-resize items-center justify-end focus-visible:outline-none"
      >
        <svg width="7" height="10" viewBox="0 0 7 10" className="fill-[#7272AB] transition-transform group-hover:scale-125">
          <path d="M0 0L7 5L0 10V0Z" />
        </svg>
        {draggingEdge === 'bottom' && (
          <>
            <span className="pointer-events-none fixed left-auto ml-9 whitespace-nowrap rounded bg-[#7272AB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FCFCFC] shadow">
              Bottom: {formatRulerValue(pageSettings.bottomMargin, unit)}
            </span>
            <div aria-hidden="true" className="pointer-events-none absolute left-full top-1/2 h-px w-[90vw] bg-[#7272AB]/50" />
          </>
        )}
      </div>
    </div>
  );
};

interface HorizontalMarginHandleProps {
  position: number;
  valueNow: number;
  maxPosition: number;
  label: string;
  unit: RulerUnit;
  isLeft: boolean;
  isDragging: boolean;
  onPointerDown: () => void;
  onDoubleClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}

const HorizontalMarginHandle = ({
  isDragging,
  isLeft,
  label,
  maxPosition,
  onDoubleClick,
  onKeyDown,
  onPointerDown,
  position,
  unit,
  valueNow,
}: HorizontalMarginHandleProps) => {
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(maxPosition)}
      aria-valuenow={Math.round(valueNow)}
      title={`${label}: ${formatRulerValue(valueNow, unit)} (drag to adjust, double-click to reset)`}
      className="group absolute top-0 z-[7] -ml-1.5 flex h-full w-3 cursor-ew-resize touch-none flex-col items-center focus-visible:outline-none"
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
      <svg width="9" height="7" viewBox="0 0 9 7" className="fill-[#7272AB] transition-transform duration-100 group-hover:scale-125">
        <path d="M0 0H9L4.5 7L0 0Z" />
      </svg>
      {isDragging && (
        <>
          <span className="pointer-events-none absolute -top-6 whitespace-nowrap rounded bg-[#7272AB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FCFCFC] shadow">
            {formatRulerValue(valueNow, unit)}
          </span>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-full h-[90vh] w-px -translate-x-1/2 bg-[#7272AB]/50"
          />
        </>
      )}
    </div>
  );
};
