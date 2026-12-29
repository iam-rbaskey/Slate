'use client';

import { CropIcon, RotateCwIcon, UploadIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ThemedSelect } from '@/components/ui/themed-select';
import type { ImageBorderStyle, ImageWrapMode } from '@/extensions/enhanced-image';
import { uploadImageToStorage } from '@/lib/image-compress';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/lib/plans';
import { useEditorStore } from '@/store/use-editor-store';

interface ImageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ImageSettingsDialog = ({ open, onOpenChange }: ImageDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const fileRef = useRef<HTMLInputElement>(null);

  const [alt, setAlt] = useState('');
  const [caption, setCaption] = useState('');
  const [wrap, setWrap] = useState<ImageWrapMode>('inline');
  const [borderStyle, setBorderStyle] = useState<ImageBorderStyle>('none');
  const [rotation, setRotation] = useState(0);
  const [src, setSrc] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!open || !editor) return;
    const attrs = editor.getAttributes('imageResize');
    const fallback = editor.getAttributes('image');
    const active = Object.keys(attrs).length > 0 ? attrs : fallback;
    setSrc(String(active.src ?? ''));
    setAlt(String(active.alt ?? ''));
    setCaption(String(active.caption ?? ''));
    setWrap((active.wrap as ImageWrapMode) || 'inline');
    setBorderStyle((active.borderStyle as ImageBorderStyle) || 'none');
    setRotation(Number(active.rotation) || 0);
  }, [open, editor]);

  const applyChanges = (nextSrc = src) => {
    if (!editor) return;
    const nodeName = editor.state.schema.nodes.imageResize ? 'imageResize' : 'image';
    editor
      .chain()
      .focus()
      .updateAttributes(nodeName, {
        src: nextSrc,
        alt,
        caption,
        wrap,
        borderStyle,
        rotation,
      })
      .run();
    onOpenChange(false);
  };

  const handleReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      toast.error('Image must be smaller than 5 MB.');
      return;
    }
    setIsBusy(true);
    try {
      const url = await uploadImageToStorage(file);
      setSrc(url);
      toast.success('Replacement image uploaded.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setIsBusy(false);
      e.target.value = '';
    }
  };

  const handleCenterCrop = async (aspect: 'square' | 'wide') => {
    if (!src) return;
    setIsBusy(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not load image for cropping (CORS restriction).'));
        img.src = src;
      });

      const targetRatio = aspect === 'square' ? 1 : 16 / 9;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      let sx = 0;
      let sy = 0;
      if (sw / sh > targetRatio) {
        sw = Math.round(sh * targetRatio);
        sx = Math.round((img.naturalWidth - sw) / 2);
      } else {
        sh = Math.round(sw / targetRatio);
        sy = Math.round((img.naturalHeight - sh) / 2);
      }

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
      if (!blob) throw new Error('Crop failed.');
      const file = new File([blob], `crop-${aspect}.webp`, { type: 'image/webp' });
      const url = await uploadImageToStorage(file);
      setSrc(url);
      toast.success(`Cropped to ${aspect === 'square' ? '1:1' : '16:9'}. Click Save to apply.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to crop image.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Image Options</DialogTitle>
        </DialogHeader>

        <input ref={fileRef} type="file" accept="image/*" onChange={handleReplace} className="hidden" />

        <div className="space-y-3 text-xs">
          <div className="space-y-1">
            <label className="font-medium text-slate-700">Alt text (Accessibility)</label>
            <Input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe this image for screen readers..." />
          </div>

          <div className="space-y-1">
            <label className="font-medium text-slate-700">Caption</label>
            <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Figure 1: ..." />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-medium">Text wrapping</label>
              <ThemedSelect
                ariaLabel="Text wrapping"
                value={wrap}
                onValueChange={(v) => setWrap(v as ImageWrapMode)}
                options={[
                  { value: 'inline', label: 'In line with text' },
                  { value: 'left', label: 'Wrap left (float)' },
                  { value: 'right', label: 'Wrap right (float)' },
                  { value: 'center', label: 'Centered block' },
                  { value: 'behind', label: 'Behind text' },
                  { value: 'front', label: 'In front of text' },
                ]}
              />
            </div>

            <div className="space-y-1">
              <label className="font-medium">Border &amp; shadow</label>
              <ThemedSelect
                ariaLabel="Border and shadow"
                value={borderStyle}
                onValueChange={(v) => setBorderStyle(v as ImageBorderStyle)}
                options={[
                  { value: 'none', label: 'None' },
                  { value: 'thin', label: 'Thin border' },
                  { value: 'rounded', label: 'Rounded corners' },
                  { value: 'shadow', label: 'Drop shadow' },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setRotation((r) => (r + 90) % 360)}>
              <RotateCwIcon className="mr-1 size-3.5" /> Rotate ({rotation}°)
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={isBusy || !src} onClick={() => void handleCenterCrop('square')}>
              <CropIcon className="mr-1 size-3.5" /> Crop 1:1
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={isBusy || !src} onClick={() => void handleCenterCrop('wide')}>
              <CropIcon className="mr-1 size-3.5" /> Crop 16:9
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={() => fileRef.current?.click()}>
              <UploadIcon className="mr-1 size-3.5" /> Replace
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={isBusy} onClick={() => applyChanges()}>
            Save image options
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
