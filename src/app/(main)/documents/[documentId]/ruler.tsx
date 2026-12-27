import { useEffect, useRef, useState } from 'react';
import { FaCaretDown } from 'react-icons/fa';

import { editorMargin, editorRulerMarkers, editorRulerMarkersMargin } from '@/config/editor';
import { getPageDimensions } from '@/types/page-settings';

import { useDocument } from './document-context';

const markers = Array.from({ length: editorRulerMarkers }, (_, i) => i);

export const Ruler = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { leftMargin, rightMargin, setLeftMargin, setRightMargin, pageSettings, zoom } = useDocument();
  const { width: pageWidth } = getPageDimensions(pageSettings);

  const [draggingSide, setDraggingSide] = useState<'left' | 'right' | null>(null);

  const leftMarginRef = useRef(leftMargin);
  const rightMarginRef = useRef(rightMargin);
  leftMarginRef.current = leftMargin;
  rightMarginRef.current = rightMargin;

  useEffect(() => {
    if (!draggingSide) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const relativeX = e.clientX - containerRect.left;
      const rawPosition = Math.max(0, Math.min(pageWidth, relativeX));

      if (draggingSide === 'left') {
        const maxLeftPosition = pageWidth - rightMarginRef.current - editorRulerMarkersMargin;
        setLeftMargin(Math.round(Math.min(rawPosition, maxLeftPosition)));
      } else {
        const maxRightPosition = pageWidth - (leftMarginRef.current + editorRulerMarkersMargin);
        const newRightPosition = Math.max(pageWidth - rawPosition, 0);
        setRightMargin(Math.round(Math.min(newRightPosition, maxRightPosition)));
      }
    };

    const handlePointerUp = () => {
      setDraggingSide(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingSide, pageWidth, setLeftMargin, setRightMargin]);

  const maxLeft = pageWidth - rightMargin - editorRulerMarkersMargin;
  const maxRight = pageWidth - leftMargin - editorRulerMarkersMargin;

  const handleLeftDoubleClick = () => {
    setLeftMargin(Math.min(editorMargin, maxLeft));
  };

  const handleRightDoubleClick = () => {
    setRightMargin(Math.min(editorMargin, maxRight));
  };

  const handleLeftKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setLeftMargin(Math.min(leftMargin + step, maxLeft));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setLeftMargin(Math.max(leftMargin - step, 0));
    }
  };

  const handleRightKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setRightMargin(Math.min(rightMargin + step, maxRight));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setRightMargin(Math.max(rightMargin - step, 0));
    }
  };

  return (
    <div
      className="relative mx-auto flex h-6 select-none items-end border-b border-gray-300 print:hidden"
      style={{ width: pageWidth, display: zoom !== 100 ? 'none' : undefined }}
    >
      <div ref={containerRef} className="relative size-full">
        <Marker
          position={leftMargin}
          maxPosition={maxLeft}
          label="Left margin"
          isLeft
          isDragging={draggingSide === 'left'}
          onPointerDown={() => setDraggingSide('left')}
          onDoubleClick={handleLeftDoubleClick}
          onKeyDown={handleLeftKeyDown}
        />
        <Marker
          position={rightMargin}
          maxPosition={maxRight}
          label="Right margin"
          isLeft={false}
          isDragging={draggingSide === 'right'}
          onPointerDown={() => setDraggingSide('right')}
          onDoubleClick={handleRightDoubleClick}
          onKeyDown={handleRightKeyDown}
        />

        <div className="absolute inset-x-0 bottom-0 h-full">
          <div className="relative h-full" style={{ width: pageWidth }}>
            {markers.map((marker) => {
              const position = (marker * pageWidth) / (editorRulerMarkers - 1);

              return (
                <div key={marker} className="absolute bottom-0" style={{ left: `${position}px` }}>
                  {marker % 10 === 0 && (
                    <>
                      <div className="absolute bottom-0 h-2 w-px bg-neutral-500" />
                      <span className="absolute bottom-2 -translate-x-1/2 transform text-[10px] text-neutral-500">{marker / 10 + 1}</span>
                    </>
                  )}

                  {marker % 5 === 0 && marker % 10 !== 0 && <div className="absolute bottom-0 h-1.5 w-px bg-neutral-500" />}
                  {marker % 5 !== 0 && <div className="absolute bottom-0 h-1 w-px bg-neutral-500" />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface MarkerProps {
  position: number;
  maxPosition: number;
  label: string;
  isLeft: boolean;
  isDragging: boolean;
  onPointerDown: () => void;
  onDoubleClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}

const Marker = ({ isDragging, isLeft, label, maxPosition, onDoubleClick, onKeyDown, onPointerDown, position }: MarkerProps) => {
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(maxPosition)}
      aria-valuenow={Math.round(position)}
      className="group absolute top-0 z-[5] -ml-2 h-full w-4 cursor-ew-resize touch-none rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      style={{ [isLeft ? 'left' : 'right']: `${position}px` }}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
    >
      <FaCaretDown className="absolute left-1/2 top-0 h-full -translate-x-1/2 transform fill-blue-500" />

      <div
        className="absolute left-1/2 top-4 h-screen w-px -translate-x-1/2 scale-x-50 transform bg-blue-500"
        style={{
          display: isDragging ? 'block' : 'none',
        }}
      />
    </div>
  );
};
