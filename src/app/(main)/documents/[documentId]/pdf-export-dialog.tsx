'use client';

import { FileDownIcon, PrinterIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ThemedSelect } from '@/components/ui/themed-select';
import { getHtmlWithAutoPageBreaks } from '@/extensions/pagination';
import { type PdfExportOptions, exportDocumentToPdf } from '@/lib/pdf-export';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';
import { PAPER_DIMENSIONS, type PageOrientation, type PaperSize } from '@/types/page-settings';

import { useDocument } from './document-context';

interface PdfExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MARGIN_PRESETS = {
  normal: { label: 'Normal (0.75 in)', top: 72, bottom: 72, left: 72, right: 72 },
  narrow: { label: 'Narrow (0.4 in)', top: 38, bottom: 38, left: 38, right: 38 },
  wide: { label: 'Wide (1.0 in)', top: 96, bottom: 96, left: 96, right: 96 },
};

export const PdfExportDialog = ({ open, onOpenChange }: PdfExportDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const { document: doc, pageSettings, leftMargin, rightMargin } = useDocument();

  const [fileName, setFileName] = useState(doc.title);
  const [paperSize, setPaperSize] = useState<PaperSize>(pageSettings.paperSize);
  const [orientation, setOrientation] = useState<PageOrientation>(pageSettings.orientation);
  const [marginPreset, setMarginPreset] = useState<PdfExportOptions['marginPreset']>('normal');
  const [marginTopPx, setMarginTopPx] = useState(pageSettings.topMargin || 56);
  const [marginBottomPx, setMarginBottomPx] = useState(pageSettings.bottomMargin || 56);
  const [marginLeftPx, setMarginLeftPx] = useState(leftMargin || 56);
  const [marginRightPx, setMarginRightPx] = useState(rightMargin || 56);
  const [scale, setScale] = useState(100);
  const [includeHeader, setIncludeHeader] = useState(Boolean(pageSettings.headerText));
  const [includeFooter, setIncludeFooter] = useState(Boolean(pageSettings.footerText));
  const [includePageNumbers, setIncludePageNumbers] = useState(pageSettings.showPageNumbers);
  const [includeBackgrounds, setIncludeBackgrounds] = useState(true);
  const [includeWatermark, setIncludeWatermark] = useState(Boolean(pageSettings.watermarkText));
  const [includeFootnotes, setIncludeFootnotes] = useState(true);

  useEffect(() => {
    if (!open) return;
    setFileName(doc.title);
    setPaperSize(pageSettings.paperSize);
    setOrientation(pageSettings.orientation);
    setMarginTopPx(pageSettings.topMargin || 56);
    setMarginBottomPx(pageSettings.bottomMargin || 56);
    setMarginLeftPx(leftMargin || 56);
    setMarginRightPx(rightMargin || 56);
    setIncludeHeader(Boolean(pageSettings.headerText));
    setIncludeFooter(Boolean(pageSettings.footerText));
    setIncludePageNumbers(pageSettings.showPageNumbers);
    setIncludeWatermark(Boolean(pageSettings.watermarkText));
  }, [open, doc.title, pageSettings, leftMargin, rightMargin]);

  const applyMarginPreset = (preset: PdfExportOptions['marginPreset']) => {
    setMarginPreset(preset);
    if (preset === 'custom') return;
    const p = MARGIN_PRESETS[preset];
    setMarginTopPx(p.top);
    setMarginBottomPx(p.bottom);
    setMarginLeftPx(p.left);
    setMarginRightPx(p.right);
  };

  const handleExport = () => {
    const matchesEditorLayout =
      paperSize === pageSettings.paperSize &&
      orientation === pageSettings.orientation &&
      scale === 100 &&
      Math.abs(marginLeftPx - (leftMargin || 56)) <= 2 &&
      Math.abs(marginRightPx - (rightMargin || 56)) <= 2 &&
      Math.abs(marginTopPx - (pageSettings.topMargin || 56)) <= 2 &&
      Math.abs(marginBottomPx - (pageSettings.bottomMargin || 56)) <= 2;

    const html = editor ? (matchesEditorLayout ? getHtmlWithAutoPageBreaks(editor) : editor.getHTML()) : doc.content;
    onOpenChange(false);
    setTimeout(() => {
      exportDocumentToPdf(html, {
        fileName: fileName.trim() || doc.title || 'document',
        paperSize,
        orientation,
        marginPreset,
        marginTopPx,
        marginBottomPx,
        marginLeftPx,
        marginRightPx,
        scale,
        includeHeader,
        includeFooter,
        includePageNumbers,
        includeBackgrounds,
        includeWatermark,
        includeFootnotes,
        headerText: pageSettings.headerText,
        footerText: pageSettings.footerText,
        watermarkText: pageSettings.watermarkText,
        watermarkOpacity: pageSettings.watermarkOpacity,
        footnotes: pageSettings.footnotes,
        documentStyles: scale === 100 ? pageSettings.documentStyles : undefined,
      });
    }, 120);
  };

  const paperDim = PAPER_DIMENSIONS[paperSize];
  const isLandscape = orientation === 'landscape';
  const aspectRatio = isLandscape ? paperDim.height / paperDim.width : paperDim.width / paperDim.height;

  const Toggle = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <label className="flex cursor-pointer items-center justify-between rounded-[10px] bg-[var(--control-bg)] px-3 py-2 text-[13.5px] font-medium text-[var(--ws-text)] hover:bg-[var(--control-hover)]">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-5 w-9 rounded-full transition-colors duration-150',
          checked ? 'bg-[#7272AB]' : 'bg-[var(--ws-border-strong)]',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-4 rounded-full bg-[#FCFCFC] shadow-sm transition-transform duration-150',
            checked ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </button>
    </label>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-4 p-4 sm:gap-5 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[19px]">
            <FileDownIcon className="size-5 text-[#7272AB]" />
            Export as PDF
          </DialogTitle>
          <DialogDescription>
            Configure page layout, margins, scale, and included elements. Exports only your document content.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_240px]">
          {/* Controls */}
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">File name</span>
              <Input value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="document" className="h-10 text-[15px]" />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">Paper size</span>
                <ThemedSelect
                  ariaLabel="PDF paper size"
                  value={paperSize}
                  onValueChange={(v) => setPaperSize(v as PaperSize)}
                  options={Object.entries(PAPER_DIMENSIONS).map(([key, cfg]) => ({ value: key, label: cfg.label }))}
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">Orientation</span>
                <ThemedSelect
                  ariaLabel="PDF orientation"
                  value={orientation}
                  onValueChange={(v) => setOrientation(v as PageOrientation)}
                  options={[
                    { value: 'portrait', label: 'Portrait' },
                    { value: 'landscape', label: 'Landscape' },
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">Margins</span>
                <ThemedSelect
                  ariaLabel="PDF margin preset"
                  value={marginPreset}
                  onValueChange={(v) => applyMarginPreset(v as PdfExportOptions['marginPreset'])}
                  options={[
                    { value: 'normal', label: 'Normal (0.75 in)' },
                    { value: 'narrow', label: 'Narrow (0.4 in)' },
                    { value: 'wide', label: 'Wide (1.0 in)' },
                    { value: 'custom', label: 'Custom (px)' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[12.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
                  <span>Scale</span>
                  <span className="font-mono text-[var(--ws-text)]">{scale}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={125}
                  step={5}
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="mt-2.5 h-2 w-full cursor-pointer accent-[#7272AB]"
                />
              </div>
            </div>

            {marginPreset === 'custom' && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ['Top', marginTopPx, setMarginTopPx],
                    ['Bottom', marginBottomPx, setMarginBottomPx],
                    ['Left', marginLeftPx, setMarginLeftPx],
                    ['Right', marginRightPx, setMarginRightPx],
                  ] as Array<[string, number, (n: number) => void]>
                ).map(([label, val, setter]) => (
                  <label key={label} className="space-y-1 text-[12px] text-[var(--ws-text-muted)]">
                    <span>{label}</span>
                    <Input
                      type="number"
                      min={12}
                      max={180}
                      value={val}
                      onChange={(e) => setter(Math.max(12, Math.min(180, Number(e.target.value) || 40)))}
                      className="h-9 text-[13.5px]"
                    />
                  </label>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <Toggle label="Header" checked={includeHeader} onChange={setIncludeHeader} />
              <Toggle label="Footer" checked={includeFooter} onChange={setIncludeFooter} />
              <Toggle label="Page numbers" checked={includePageNumbers} onChange={setIncludePageNumbers} />
              <Toggle label="Colors & fills" checked={includeBackgrounds} onChange={setIncludeBackgrounds} />
              <Toggle label="Watermark" checked={includeWatermark} onChange={setIncludeWatermark} />
              <Toggle label="Footnotes" checked={includeFootnotes} onChange={setIncludeFootnotes} />
            </div>
          </div>

          {/* Live page layout preview */}
          <div className="flex flex-col items-center justify-center rounded-[14px] bg-[var(--control-bg)] p-4">
            <span className="mb-3 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">Page Preview</span>
            <div
              className="relative flex w-full max-w-[190px] flex-col justify-between overflow-hidden rounded-[6px] border border-[var(--ws-border-strong)] bg-[#FCFCFC] text-[#111111] shadow-md"
              style={{
                aspectRatio: String(aspectRatio),
                padding: `${Math.round(marginTopPx / 6)}px ${Math.round(marginRightPx / 6)}px ${Math.round(marginBottomPx / 6)}px ${Math.round(marginLeftPx / 6)}px`,
              }}
            >
              <div className="text-center text-[7px] text-slate-400">{includeHeader ? pageSettings.headerText || 'Header' : ''}</div>
              <div className="flex-1 space-y-1.5 py-2">
                <div className="h-2 w-2/3 rounded bg-slate-800/80" />
                <div className="h-1 w-full rounded bg-slate-300" />
                <div className="h-1 w-11/12 rounded bg-slate-300" />
                <div className="h-1 w-4/5 rounded bg-slate-300" />
                <div className="mt-2 h-1 w-full rounded bg-slate-300" />
                <div className="h-1 w-5/6 rounded bg-slate-300" />
                <div className="mt-2 h-6 w-full rounded border border-slate-200 bg-slate-100/80" />
              </div>
              {includeWatermark && pageSettings.watermarkText && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="-rotate-45 text-[11px] font-black uppercase tracking-widest text-slate-900/15">
                    {pageSettings.watermarkText}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-[7px] text-slate-400">
                <span className="truncate">{includeFooter ? pageSettings.footerText || 'Footer' : ''}</span>
                <span>{includePageNumbers ? '1 / 1' : ''}</span>
              </div>
            </div>
            <span className="mt-3 text-[12px] text-[var(--ws-text-muted)]">
              {paperDim.label} · {isLandscape ? 'Landscape' : 'Portrait'} · {scale}%
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleExport} className="gap-2 bg-[#7272AB] text-[#FCFCFC] hover:bg-[#7272AB]/90">
            <PrinterIcon className="size-4" />
            Save / Print PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
