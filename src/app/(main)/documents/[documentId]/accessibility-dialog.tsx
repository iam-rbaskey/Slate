'use client';

import { AlertTriangleIcon, CheckCircle2Icon, ShieldCheckIcon } from 'lucide-react';
import { useMemo } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { checkAccessibility } from '@/lib/accessibility';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/use-editor-store';

import { useDocument } from './document-context';

interface AccessibilityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const AccessibilityDialog = ({ open, onOpenChange }: AccessibilityDialogProps) => {
  const editor = useEditorStore((state) => state.editor);
  const { pageSettings } = useDocument();

  const issues = useMemo(() => {
    if (!open || !editor) return [];
    return checkAccessibility(editor, pageSettings.darkPageCanvas ? '#1e293b' : pageSettings.pageColor || '#ffffff');
  }, [open, editor, pageSettings.darkPageCanvas, pageSettings.pageColor]);

  const jumpTo = (pos?: number) => {
    if (!editor || pos === undefined) return;
    editor
      .chain()
      .focus()
      .setTextSelection(Math.min(pos + 1, editor.state.doc.content.size))
      .run();
    const dom = editor.view.nodeDOM(pos);
    if (dom instanceof HTMLElement) dom.scrollIntoView({ behavior: 'smooth', block: 'center' });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheckIcon className="size-4 text-indigo-600" />
            Accessibility Checker
          </DialogTitle>
          <DialogDescription>
            Checks missing alt text, heading hierarchy, table headers, generic links, and WCAG contrast.
          </DialogDescription>
        </DialogHeader>

        {issues.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-6 text-center text-emerald-800">
            <CheckCircle2Icon className="size-7 text-emerald-600" />
            <p className="text-sm font-semibold">No accessibility issues found!</p>
          </div>
        ) : (
          <ul className="space-y-2 text-xs">
            {issues.map((issue) => (
              <li
                key={issue.id}
                className={cn(
                  'rounded-md border p-3',
                  issue.severity === 'error' ? 'border-rose-200 bg-rose-50/70' : 'border-amber-200 bg-amber-50/70',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangleIcon
                      className={cn('mt-0.5 size-4 shrink-0', issue.severity === 'error' ? 'text-rose-600' : 'text-amber-600')}
                    />
                    <div>
                      <p className="font-semibold text-slate-900">{issue.message}</p>
                      <p className="text-slate-600">{issue.detail}</p>
                    </div>
                  </div>
                  {issue.pos !== undefined && (
                    <button
                      type="button"
                      onClick={() => jumpTo(issue.pos)}
                      className="shrink-0 font-semibold text-indigo-700 hover:underline"
                    >
                      Jump
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
};
