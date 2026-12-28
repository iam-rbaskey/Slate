import ImageResize from 'tiptap-extension-resize-image';

export type ImageWrapMode = 'inline' | 'left' | 'right' | 'center' | 'behind' | 'front';
export type ImageBorderStyle = 'none' | 'thin' | 'rounded' | 'shadow';

/**
 * Extends tiptap-extension-resize-image with Word/Docs metadata:
 * alt text, caption, 90-degree rotation, text wrapping, border, and shadow.
 */
export const EnhancedImage = ImageResize.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      alt: {
        default: '',
        parseHTML: (el: HTMLElement) => el.getAttribute('alt') || '',
        renderHTML: (attrs: Record<string, unknown>) => ({ alt: (attrs.alt as string) || '' }),
      },
      caption: {
        default: '',
        parseHTML: (el: HTMLElement) => el.getAttribute('data-caption') || '',
        renderHTML: (attrs: Record<string, unknown>) => (attrs.caption ? { 'data-caption': attrs.caption, title: attrs.caption } : {}),
      },
      rotation: {
        default: 0,
        parseHTML: (el: HTMLElement) => Number.parseInt(el.getAttribute('data-rotation') || '0', 10) || 0,
        renderHTML: (attrs: Record<string, unknown>) => {
          const deg = (attrs.rotation as number) || 0;
          if (!deg) return {};
          return {
            'data-rotation': String(deg),
            style: `transform: rotate(${deg}deg)`,
          };
        },
      },
      wrap: {
        default: 'inline' as ImageWrapMode,
        parseHTML: (el: HTMLElement) => (el.getAttribute('data-wrap') as ImageWrapMode | null) || 'inline',
        renderHTML: (attrs: Record<string, unknown>) => {
          const mode = (attrs.wrap as ImageWrapMode) || 'inline';
          if (mode === 'inline') return {};
          const wrapCss: Record<ImageWrapMode, string> = {
            inline: '',
            left: 'float: left; margin: 0.25rem 1rem 0.5rem 0;',
            right: 'float: right; margin: 0.25rem 0 0.5rem 1rem;',
            center: 'display: block; margin: 1rem auto;',
            behind: 'position: relative; z-index: 0; opacity: 0.85;',
            front: 'position: relative; z-index: 5;',
          };
          return {
            'data-wrap': mode,
            style: wrapCss[mode] || '',
          };
        },
      },
      borderStyle: {
        default: 'none' as ImageBorderStyle,
        parseHTML: (el: HTMLElement) => (el.getAttribute('data-border-style') as ImageBorderStyle | null) || 'none',
        renderHTML: (attrs: Record<string, unknown>) => {
          const style = (attrs.borderStyle as ImageBorderStyle) || 'none';
          if (style === 'none') return {};
          const cssMap: Record<ImageBorderStyle, string> = {
            none: '',
            thin: 'border: 1px solid #94a3b8; padding: 2px;',
            rounded: 'border-radius: 12px;',
            shadow: 'box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.25); border-radius: 6px;',
          };
          return { 'data-border-style': style, style: cssMap[style] || '' };
        },
      },
    };
  },
});
