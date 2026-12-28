'use client';

import { PaletteIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FONT_OPTIONS } from '@/lib/google-fonts';
import { type DocumentStyles, STYLE_PRESETS, type StyleDefinition } from '@/types/page-settings';

import { useDocument } from './document-context';

interface StylesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STYLE_KEYS: Array<{ key: keyof DocumentStyles; label: string }> = [
  { key: 'normal', label: 'Normal Text' },
  { key: 'h1', label: 'Heading 1' },
  { key: 'h2', label: 'Heading 2' },
  { key: 'h3', label: 'Heading 3' },
  { key: 'quote', label: 'Blockquote' },
];

export const StylesDialog = ({ open, onOpenChange }: StylesDialogProps) => {
  const { pageSettings, updatePageSettings } = useDocument();
  const styles = pageSettings.documentStyles;

  const updateKey = (key: keyof DocumentStyles, patch: Partial<StyleDefinition>) => {
    updatePageSettings({
      documentStyles: {
        ...styles,
        [key]: { ...styles[key], ...patch },
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[82vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PaletteIcon className="size-4 text-indigo-600" />
            Document Style Gallery
          </DialogTitle>
          <DialogDescription>
            Updating a linked style updates every matching heading or paragraph across the entire document.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {STYLE_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updatePageSettings({ documentStyles: preset.styles })}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        <div className="space-y-3">
          {STYLE_KEYS.map(({ key, label }) => {
            const def = styles[key];
            return (
              <div key={key} className="grid grid-cols-2 items-center gap-2 rounded-md border bg-slate-50/70 p-2.5 sm:grid-cols-5">
                <span className="col-span-2 text-xs font-semibold text-slate-800 sm:col-span-1">{label}</span>

                <select
                  aria-label={`${label} font`}
                  value={def.fontFamily ?? 'Inter'}
                  onChange={(e) => updateKey(key, { fontFamily: e.target.value })}
                  className="h-8 rounded border bg-white px-2 text-xs"
                >
                  {FONT_OPTIONS.slice(0, 12).map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>

                <Input
                  aria-label={`${label} size`}
                  value={def.fontSize ?? '14px'}
                  onChange={(e) => updateKey(key, { fontSize: e.target.value })}
                  className="h-8 text-xs"
                  placeholder="14px"
                />

                <Input
                  aria-label={`${label} line height`}
                  value={def.lineHeight ?? '1.5'}
                  onChange={(e) => updateKey(key, { lineHeight: e.target.value })}
                  className="h-8 text-xs"
                  placeholder="1.5"
                />

                <input
                  type="color"
                  aria-label={`${label} color`}
                  value={def.color ?? '#0f172a'}
                  onChange={(e) => updateKey(key, { color: e.target.value })}
                  className="h-8 w-full cursor-pointer rounded border bg-white p-0.5"
                />
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};
