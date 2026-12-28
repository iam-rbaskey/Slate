'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  DEFAULT_PAGE_SETTINGS,
  PAPER_DIMENSIONS,
  type PageBorderStyle,
  type PageOrientation,
  type PaperSize,
  WATERMARK_PRESETS,
} from '@/types/page-settings';

import { useDocument } from './document-context';

type Tab = 'layout' | 'header-footer' | 'watermark';

const PAGE_COLORS = ['#ffffff', '#fffdf5', '#f8fafc', '#f0fdf4', '#eff6ff', '#fef2f2', '#faf5ff'];

export const PageSetupDialog = () => {
  const { pageSettings, updatePageSettings, leftMargin, rightMargin, setLeftMargin, setRightMargin, isPageSetupOpen, setIsPageSetupOpen } =
    useDocument();
  const [tab, setTab] = useState<Tab>('layout');

  const tabs: { id: Tab; label: string }[] = [
    { id: 'layout', label: 'Paper & Layout' },
    { id: 'header-footer', label: 'Header & Footer' },
    { id: 'watermark', label: 'Watermark' },
  ];

  return (
    <Dialog open={isPageSetupOpen} onOpenChange={setIsPageSetupOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Page Setup</DialogTitle>
          <DialogDescription>Configure paper size, orientation, margins, columns, headers, footers, and watermark.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 rounded-md border bg-slate-50 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'flex-1 rounded px-2 py-1 text-xs font-medium transition',
                tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'layout' && (
          <div className="flex flex-col gap-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 font-medium">
                Paper Size
                <select
                  value={pageSettings.paperSize}
                  onChange={(e) => updatePageSettings({ paperSize: e.target.value as PaperSize })}
                  className="h-9 rounded-md border bg-white px-2 text-xs"
                >
                  {Object.entries(PAPER_DIMENSIONS).map(([key, cfg]) => (
                    <option key={key} value={key}>
                      {cfg.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 font-medium">
                Orientation
                <select
                  value={pageSettings.orientation}
                  onChange={(e) => updatePageSettings({ orientation: e.target.value as PageOrientation })}
                  className="h-9 rounded-md border bg-white px-2 text-xs"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 font-medium">
                Columns
                <select
                  value={pageSettings.columns}
                  onChange={(e) => updatePageSettings({ columns: Number(e.target.value) as 1 | 2 | 3 })}
                  className="h-9 rounded-md border bg-white px-2 text-xs"
                >
                  <option value={1}>1 Column</option>
                  <option value={2}>2 Columns</option>
                  <option value={3}>3 Columns</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 font-medium">
                Page Border
                <select
                  value={pageSettings.pageBorder}
                  onChange={(e) => updatePageSettings({ pageBorder: e.target.value as PageBorderStyle })}
                  className="h-9 rounded-md border bg-white px-2 text-xs"
                >
                  <option value="none">None</option>
                  <option value="thin">Thin Box</option>
                  <option value="double">Double Border</option>
                  <option value="accent">Accent Frame</option>
                </select>
              </label>
            </div>

            <div>
              <p className="mb-1 font-medium">Margins (px)</p>
              <div className="grid grid-cols-4 gap-2">
                <label className="flex flex-col gap-0.5 text-[11px] text-muted-foreground">
                  Top
                  <Input
                    type="number"
                    min={16}
                    max={160}
                    value={pageSettings.topMargin}
                    onChange={(e) => updatePageSettings({ topMargin: Math.max(16, Math.min(160, Number(e.target.value) || 40)) })}
                    className="h-8 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[11px] text-muted-foreground">
                  Bottom
                  <Input
                    type="number"
                    min={16}
                    max={160}
                    value={pageSettings.bottomMargin}
                    onChange={(e) => updatePageSettings({ bottomMargin: Math.max(16, Math.min(160, Number(e.target.value) || 40)) })}
                    className="h-8 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[11px] text-muted-foreground">
                  Left
                  <Input
                    type="number"
                    min={0}
                    max={250}
                    value={Math.round(leftMargin)}
                    onChange={(e) => setLeftMargin(Math.max(0, Math.min(250, Number(e.target.value) || 0)))}
                    className="h-8 text-xs"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[11px] text-muted-foreground">
                  Right
                  <Input
                    type="number"
                    min={0}
                    max={250}
                    value={Math.round(rightMargin)}
                    onChange={(e) => setRightMargin(Math.max(0, Math.min(250, Number(e.target.value) || 0)))}
                    className="h-8 text-xs"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="mb-1.5 font-medium">Page Color</p>
              <div className="flex items-center gap-2">
                {PAGE_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Page color ${color}`}
                    onClick={() => updatePageSettings({ pageColor: color })}
                    className={cn(
                      'size-6 rounded-full border border-slate-300 transition hover:scale-110',
                      pageSettings.pageColor === color && 'ring-2 ring-indigo-600 ring-offset-1',
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom page color"
                  value={pageSettings.pageColor}
                  onChange={(e) => updatePageSettings({ pageColor: e.target.value })}
                  className="size-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'header-footer' && (
          <div className="flex flex-col gap-3 text-xs">
            <label className="flex flex-col gap-1 font-medium">
              Header Text
              <Input
                placeholder="e.g., Company Name — Confidential Report"
                value={pageSettings.headerText}
                onChange={(e) => updatePageSettings({ headerText: e.target.value })}
                className="h-9 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1 font-medium">
              Footer Text
              <Input
                placeholder="e.g., © 2026 BASKEYS Studio"
                value={pageSettings.footerText}
                onChange={(e) => updatePageSettings({ footerText: e.target.value })}
                className="h-9 text-xs"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 pt-1 font-medium">
              <input
                type="checkbox"
                checked={pageSettings.showPageNumbers}
                onChange={(e) => updatePageSettings({ showPageNumbers: e.target.checked })}
                className="size-4 accent-indigo-600"
              />
              Show page numbers in footer
            </label>

            <label className="flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={pageSettings.differentFirstPage}
                onChange={(e) => updatePageSettings({ differentFirstPage: e.target.checked })}
                className="size-4 accent-indigo-600"
              />
              Different first page header &amp; footer
            </label>

            {pageSettings.differentFirstPage && (
              <div className="grid grid-cols-2 gap-2 rounded-md border bg-slate-50 p-2">
                <Input
                  placeholder="First page header"
                  value={pageSettings.firstPageHeader}
                  onChange={(e) => updatePageSettings({ firstPageHeader: e.target.value })}
                  className="h-8 text-xs"
                />
                <Input
                  placeholder="First page footer"
                  value={pageSettings.firstPageFooter}
                  onChange={(e) => updatePageSettings({ firstPageFooter: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={pageSettings.oddEvenHeaders}
                onChange={(e) => updatePageSettings({ oddEvenHeaders: e.target.checked })}
                className="size-4 accent-indigo-600"
              />
              Different odd &amp; even page headers/footers
            </label>

            {pageSettings.oddEvenHeaders && (
              <div className="grid grid-cols-2 gap-2 rounded-md border bg-slate-50 p-2">
                <Input
                  placeholder="Even page header"
                  value={pageSettings.evenHeader}
                  onChange={(e) => updatePageSettings({ evenHeader: e.target.value })}
                  className="h-8 text-xs"
                />
                <Input
                  placeholder="Even page footer"
                  value={pageSettings.evenFooter}
                  onChange={(e) => updatePageSettings({ evenFooter: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            )}
          </div>
        )}

        {tab === 'watermark' && (
          <div className="flex flex-col gap-3 text-xs">
            <div>
              <p className="mb-1.5 font-medium">Presets</p>
              <div className="flex flex-wrap gap-1.5">
                {WATERMARK_PRESETS.map((preset) => (
                  <button
                    key={preset || 'none'}
                    type="button"
                    onClick={() => updatePageSettings({ watermarkText: preset })}
                    className={cn(
                      'rounded-md border px-2.5 py-1 text-xs font-medium transition',
                      pageSettings.watermarkText === preset
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 hover:bg-slate-50',
                    )}
                  >
                    {preset || 'None'}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1 font-medium">
              Custom Watermark Text
              <Input
                placeholder="Enter watermark text..."
                value={pageSettings.watermarkText}
                onChange={(e) => updatePageSettings({ watermarkText: e.target.value })}
                className="h-9 text-xs"
              />
            </label>

            <label className="flex flex-col gap-1 font-medium">
              Opacity ({Math.round(pageSettings.watermarkOpacity * 100)}%)
              <input
                type="range"
                min={0.05}
                max={0.4}
                step={0.01}
                value={pageSettings.watermarkOpacity}
                onChange={(e) => updatePageSettings({ watermarkOpacity: Number(e.target.value) })}
                className="accent-indigo-600"
              />
            </label>
          </div>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={() => updatePageSettings(DEFAULT_PAGE_SETTINGS)}>
            Reset Defaults
          </Button>
          <Button type="button" size="sm" onClick={() => setIsPageSetupOpen(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
