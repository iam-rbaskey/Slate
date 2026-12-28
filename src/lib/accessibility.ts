import type { Editor } from '@tiptap/core';

export interface AccessibilityIssue {
  id: string;
  severity: 'error' | 'warning';
  category: 'image' | 'heading' | 'link' | 'table' | 'contrast';
  message: string;
  detail: string;
  pos?: number;
}

const GENERIC_LINK_LABELS = new Set(['click here', 'here', 'read more', 'more', 'link', 'learn more']);

function parseHexColor(color: string): [number, number, number] | null {
  const trimmed = color.trim();
  const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex.length === 3) {
      return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)];
    }
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }
  const rgbMatch = trimmed.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(fg: string, bg: string): number | null {
  const fgRgb = parseHexColor(fg);
  const bgRgb = parseHexColor(bg);
  if (!fgRgb || !bgRgb) return null;
  const l1 = relativeLuminance(fgRgb);
  const l2 = relativeLuminance(bgRgb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function checkAccessibility(editor: Editor, pageBackground = '#ffffff'): AccessibilityIssue[] {
  const issues: AccessibilityIssue[] = [];
  let idx = 0;
  let lastHeadingLevel = 0;

  editor.state.doc.descendants((node, pos) => {
    // Images missing alt text
    if (node.type.name === 'image' || node.type.name === 'imageResize') {
      const alt = String(node.attrs.alt ?? '').trim();
      if (!alt) {
        issues.push({
          id: `a11y-${idx++}`,
          severity: 'error',
          category: 'image',
          message: 'Image is missing alternative text',
          detail: 'Add descriptive alt text so screen readers can explain the image.',
          pos,
        });
      }
    }

    // Headings hierarchy & empty headings
    if (node.type.name === 'heading') {
      const level = (node.attrs.level as number) || 1;
      const text = node.textContent.trim();
      if (!text) {
        issues.push({
          id: `a11y-${idx++}`,
          severity: 'warning',
          category: 'heading',
          message: `Empty Heading ${level}`,
          detail: 'Remove empty heading blocks so document navigation stays accurate.',
          pos,
        });
      } else {
        if (lastHeadingLevel > 0 && level > lastHeadingLevel + 1) {
          issues.push({
            id: `a11y-${idx++}`,
            severity: 'warning',
            category: 'heading',
            message: `Skipped heading level (H${lastHeadingLevel} → H${level})`,
            detail: `Consider using Heading ${lastHeadingLevel + 1} instead of Heading ${level} for clear structure.`,
            pos,
          });
        }
        lastHeadingLevel = level;
      }
    }

    // Tables missing header row
    if (node.type.name === 'table') {
      const firstRow = node.firstChild;
      let hasHeader = false;
      firstRow?.forEach((cell) => {
        if (cell.type.name === 'tableHeader') hasHeader = true;
      });
      if (!hasHeader) {
        issues.push({
          id: `a11y-${idx++}`,
          severity: 'warning',
          category: 'table',
          message: 'Table is missing a header row',
          detail: 'Toggle "Header row" in the Table toolbar so assistive tools can identify columns.',
          pos,
        });
      }
    }

    // Links & low color contrast on text nodes
    if (node.isText) {
      const text = node.text ?? '';
      for (const mark of node.marks) {
        if (mark.type.name === 'link') {
          const clean = text.trim().toLowerCase();
          if (!clean) {
            issues.push({
              id: `a11y-${idx++}`,
              severity: 'error',
              category: 'link',
              message: 'Empty link text',
              detail: 'Add meaningful text describing where this link goes.',
              pos,
            });
          } else if (GENERIC_LINK_LABELS.has(clean)) {
            issues.push({
              id: `a11y-${idx++}`,
              severity: 'warning',
              category: 'link',
              message: `Generic link text "${text.trim()}"`,
              detail: 'Describe the destination instead of using generic phrases like "click here".',
              pos,
            });
          }
        }

        if (mark.type.name === 'textStyle' && typeof mark.attrs.color === 'string' && text.trim()) {
          const ratio = getContrastRatio(mark.attrs.color, pageBackground);
          if (ratio !== null && ratio < 4.5) {
            issues.push({
              id: `a11y-${idx++}`,
              severity: ratio < 3 ? 'error' : 'warning',
              category: 'contrast',
              message: `Low text contrast (${ratio.toFixed(1)}:1)`,
              detail: `Color ${mark.attrs.color} against ${pageBackground} is below WCAG AA (4.5:1).`,
              pos,
            });
          }
        }
      }
    }
  });

  return issues;
}
