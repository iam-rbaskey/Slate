'use client';

import { CircleIcon, EraserIcon, MinusIcon, PenIcon, SquareIcon, Trash2Icon, Undo2Icon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { uploadImageToStorage } from '@/lib/image-compress';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

type Tool = 'pen' | 'line' | 'rect' | 'circle' | 'eraser';

interface DrawingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const DrawingDialog = ({ open, onOpenChange }: DrawingDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#1e293b');
  const [width, setWidth] = useState(3);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    historyRef.current = [];
    requestAnimationFrame(() => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && canvasRef.current) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    });
  }, [open]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pos = getPos(e);
    startRef.current = pos;
    setIsDrawing(true);

    if (tool === 'pen' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineWidth = tool === 'eraser' ? width * 4 : width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !startRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pos = getPos(e);
    if (tool === 'pen' || tool === 'eraser') {
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      return;
    }

    if (snapshotRef.current) ctx.putImageData(snapshotRef.current, 0, 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    if (tool === 'line') {
      ctx.moveTo(startRef.current.x, startRef.current.y);
      ctx.lineTo(pos.x, pos.y);
    } else if (tool === 'rect') {
      ctx.strokeRect(startRef.current.x, startRef.current.y, pos.x - startRef.current.x, pos.y - startRef.current.y);
    } else if (tool === 'circle') {
      const rx = Math.abs(pos.x - startRef.current.x) / 2;
      const ry = Math.abs(pos.y - startRef.current.y) / 2;
      const cx = Math.min(startRef.current.x, pos.x) + rx;
      const cy = Math.min(startRef.current.y, pos.y) + ry;
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    }
    ctx.stroke();
  };

  const handleUp = () => {
    setIsDrawing(false);
    startRef.current = null;
    snapshotRef.current = null;
  };

  const handleUndo = () => {
    const ctx = canvasRef.current?.getContext('2d');
    const prev = historyRef.current.pop();
    if (ctx && prev) ctx.putImageData(prev, 0, 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleInsert = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !editor) return;
    setIsSaving(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
      if (!blob) throw new Error('Could not export drawing.');
      const file = new File([blob], 'drawing.webp', { type: 'image/webp' });
      const url = await uploadImageToStorage(file);
      const nodeName = editor.state.schema.nodes.imageResize ? 'imageResize' : 'image';
      editor
        .chain()
        .focus()
        .insertContent({ type: nodeName, attrs: { src: url, alt: 'Drawing' } })
        .run();
      onOpenChange(false);
      toast.success('Drawing inserted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to insert drawing.');
    } finally {
      setIsSaving(false);
    }
  };

  const tools: Array<{ id: Tool; icon: React.ComponentType<{ className?: string }>; label: string }> = [
    { id: 'pen', icon: PenIcon, label: 'Pen' },
    { id: 'line', icon: MinusIcon, label: 'Line' },
    { id: 'rect', icon: SquareIcon, label: 'Rectangle' },
    { id: 'circle', icon: CircleIcon, label: 'Circle' },
    { id: 'eraser', icon: EraserIcon, label: 'Eraser' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Drawing Canvas</DialogTitle>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-slate-50 p-1.5">
          <div className="flex items-center gap-1">
            {tools.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => setTool(id)}
                className={cn('rounded p-1.5', tool === id ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-200')}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Stroke color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-7 w-8 cursor-pointer"
            />
            <input
              type="range"
              min={1}
              max={12}
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
              aria-label="Stroke width"
              className="w-20 accent-indigo-600"
            />
            <Button type="button" variant="ghost" size="icon" className="size-7" onClick={handleUndo} title="Undo">
              <Undo2Icon className="size-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="size-7 text-rose-600" onClick={handleClear} title="Clear canvas">
              <Trash2Icon className="size-4" />
            </Button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={700}
          height={360}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
          className="w-full cursor-crosshair touch-none rounded-md border bg-white shadow-inner"
        />

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={isSaving} onClick={() => void handleInsert()}>
            {isSaving ? 'Uploading...' : 'Insert drawing'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
