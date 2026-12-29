'use client';

import { BracesIcon, GitCompareArrowsIcon, MousePointerClickIcon, RulerIcon, WifiOffIcon } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const SEEN_STORAGE_KEY = 'slate:features-popup-seen-v2';

interface FeatureItem {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  accent?: 'primary' | 'secondary';
}

const EXCLUSIVE_FEATURES: FeatureItem[] = [
  {
    icon: GitCompareArrowsIcon,
    title: 'Red & Green Change Timeline',
    description: 'Every edit is captured automatically—compare versions line by line and step back anytime.',
    accent: 'primary',
  },
  {
    icon: BracesIcon,
    title: 'Reads Markdown, Data & Code',
    description: 'Open notes, JSON, or code files right inside your workspace with a clean live preview.',
    accent: 'secondary',
  },
  {
    icon: RulerIcon,
    title: 'Top & Side Drag Rulers',
    description: 'Drag margins on both edges of the page and switch units between inches, cm, or px.',
    accent: 'primary',
  },
  {
    icon: WifiOffIcon,
    title: 'Keep Writing Offline',
    description: 'No internet? Your edits save safely on your device and sync once you are back online.',
    accent: 'secondary',
  },
  {
    icon: MousePointerClickIcon,
    title: 'Custom Right-Click & Colors',
    description: 'Right-click anywhere for quick tools, and set any text, highlight, or selection hex color.',
    accent: 'primary',
  },
];

export const WelcomeFeaturesDialog = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(SEEN_STORAGE_KEY);
      if (!seen) setOpen(true);
    } catch {
      // Ignore storage read errors.
    }
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      try {
        window.localStorage.setItem(SEEN_STORAGE_KEY, '1');
      } catch {
        // Ignore storage write errors.
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[440px] gap-4 p-5 sm:p-6">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-3">
            <Image src="/slate_logo.png" alt="Slate" width={34} height={34} className="rounded-[9px]" />
            <div>
              <DialogTitle className="text-[18px] font-semibold tracking-tight text-[var(--ws-text)]">
                What makes Slate different
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[var(--ws-text-muted)]">A quick look — shown once.</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ul className="space-y-2.5">
          {EXCLUSIVE_FEATURES.map((feature) => {
            const Icon = feature.icon;
            const isSecondary = feature.accent === 'secondary';
            return (
              <li
                key={feature.title}
                className="flex items-start gap-3 rounded-[12px] border border-[var(--ws-border)] bg-[var(--control-bg)] p-3"
              >
                <span
                  className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[9px]"
                  style={{
                    backgroundColor: isSecondary ? 'var(--accent-secondary-soft)' : 'var(--accent-soft)',
                    color: isSecondary ? '#7899D4' : '#7272AB',
                  }}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold leading-snug text-[var(--ws-text)]">{feature.title}</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[var(--ws-text-secondary)]">{feature.description}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <DialogFooter className="pt-1 sm:justify-end">
          <Button
            type="button"
            onClick={() => handleOpenChange(false)}
            className="w-full rounded-[10px] bg-[#7272AB] px-6 text-[#FCFCFC] hover:bg-[#7272AB]/90 sm:w-auto"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
