import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { ChartNodeView } from '@/components/chart-view';

export type ChartKind = 'bar' | 'line' | 'pie';

export interface ChartDatum {
  label: string;
  value: number;
}

export const DEFAULT_CHART_DATA: ChartDatum[] = [
  { label: 'Q1', value: 42 },
  { label: 'Q2', value: 68 },
  { label: 'Q3', value: 55 },
  { label: 'Q4', value: 89 },
];

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    chartBlock: {
      insertChart: (chartType?: ChartKind) => ReturnType;
    };
  }
}

export const ChartBlockExtension = Node.create({
  name: 'chartBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      chartType: {
        default: 'bar' as ChartKind,
        parseHTML: (el) => (el.getAttribute('data-chart-type') as ChartKind | null) || 'bar',
        renderHTML: (attrs) => ({ 'data-chart-type': attrs.chartType || 'bar' }),
      },
      title: {
        default: 'Quarterly Revenue',
        parseHTML: (el) => el.getAttribute('data-title') || 'Chart',
        renderHTML: (attrs) => ({ 'data-title': attrs.title || 'Chart' }),
      },
      data: {
        default: JSON.stringify(DEFAULT_CHART_DATA),
        parseHTML: (el) => el.getAttribute('data-values') || JSON.stringify(DEFAULT_CHART_DATA),
        renderHTML: (attrs) => ({ 'data-values': attrs.data || JSON.stringify(DEFAULT_CHART_DATA) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="chart-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'chart-block', class: 'chart-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ChartNodeView);
  },

  addCommands() {
    return {
      insertChart:
        (chartType = 'bar') =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              chartType,
              title: chartType === 'pie' ? 'Market Share' : chartType === 'line' ? 'Monthly Trend' : 'Quarterly Revenue',
              data: JSON.stringify(DEFAULT_CHART_DATA),
            },
          }),
    };
  },
});
