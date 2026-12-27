'use client';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { useDocument } from './document-context';

const SHORTCUT_GROUPS = [
  {
    title: 'Editing',
    items: [
      { action: 'Undo', keys: '⌘ Z' },
      { action: 'Redo', keys: '⌘ ⇧ Z' },
      { action: 'Find & Replace', keys: '⌘ F / ⌘ H' },
      { action: 'Print / Save PDF', keys: '⌘ P' },
      { action: 'Insert Page Break', keys: '⌘ Enter' },
      { action: 'Keyboard Shortcuts', keys: '⌘ /' },
    ],
  },
  {
    title: 'Formatting',
    items: [
      { action: 'Bold', keys: '⌘ B' },
      { action: 'Italic', keys: '⌘ I' },
      { action: 'Underline', keys: '⌘ U' },
      { action: 'Strikethrough', keys: '⌘ ⇧ S' },
      { action: 'Superscript', keys: '⌘ .' },
      { action: 'Subscript', keys: '⌘ ,' },
      { action: 'Indent / Outdent', keys: 'Tab / ⇧ Tab' },
    ],
  },
];

export const ShortcutsDialog = () => {
  const { isShortcutsOpen, setIsShortcutsOpen } = useDocument();

  return (
    <Dialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
          <DialogDescription>Work faster in Slate using shortcuts.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{group.title}</h4>
              <div className="divide-y rounded-md border text-xs">
                {group.items.map((item) => (
                  <div key={item.action} className="flex items-center justify-between px-3 py-2">
                    <span>{item.action}</span>
                    <kbd className="rounded border bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
