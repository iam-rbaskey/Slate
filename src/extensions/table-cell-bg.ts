import { Table, TableCell, TableHeader } from '@tiptap/extension-table';

const cellAttributes = {
  backgroundColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.backgroundColor || null,
    renderHTML: (attributes: Record<string, unknown>) => {
      const color = attributes.backgroundColor as string | null;
      return color ? { style: `background-color: ${color}` } : {};
    },
  },
  verticalAlign: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.verticalAlign || null,
    renderHTML: (attributes: Record<string, unknown>) => {
      const align = attributes.verticalAlign as string | null;
      return align ? { style: `vertical-align: ${align}` } : {};
    },
  },
  borderColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute('data-border-color') || null,
    renderHTML: (attributes: Record<string, unknown>) => {
      const color = attributes.borderColor as string | null;
      return color ? { 'data-border-color': color, style: `border-color: ${color}` } : {};
    },
  },
  borderWidth: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute('data-border-width') || null,
    renderHTML: (attributes: Record<string, unknown>) => {
      const width = attributes.borderWidth as string | null;
      if (!width) return {};
      if (width === '0') return { 'data-border-width': '0', style: 'border-style: none' };
      return { 'data-border-width': width, style: `border-width: ${width}px; border-style: solid` };
    },
  },
  cellPadding: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute('data-cell-padding') || null,
    renderHTML: (attributes: Record<string, unknown>) => {
      const pad = attributes.cellPadding as string | null;
      return pad ? { 'data-cell-padding': pad, style: `padding: ${pad}` } : {};
    },
  },
};

export type TableTheme = 'default' | 'striped' | 'minimal' | 'accent' | 'gridless';

export const CustomTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableTheme: {
        default: 'default',
        parseHTML: (element: HTMLElement) => (element.getAttribute('data-table-theme') as TableTheme | null) || 'default',
        renderHTML: (attributes: Record<string, unknown>) => {
          const theme = (attributes.tableTheme as TableTheme | null) || 'default';
          if (theme === 'default') return {};
          return { 'data-table-theme': theme };
        },
      },
    };
  },
});

export const CustomTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...cellAttributes,
    };
  },
});

export const CustomTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...cellAttributes,
    };
  },
});
