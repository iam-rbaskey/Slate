'use client';

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react';
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ThemedSelect } from '@/components/ui/themed-select';
import { type ChartDatum, type ChartKind, DEFAULT_CHART_DATA } from '@/extensions/chart-node';
import { cn } from '@/lib/utils';

const PALETTE = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f43f5e'];

function parseData(raw: unknown): ChartDatum[] {
  try {
    const parsed = JSON.parse(String(raw)) as ChartDatum[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // fallback
  }
  return DEFAULT_CHART_DATA;
}

export const ChartNodeView = ({ node, updateAttributes, deleteNode, selected }: NodeViewProps) => {
  const chartType = (node.attrs.chartType as ChartKind) || 'bar';
  const title = String(node.attrs.title ?? 'Chart');
  const data = useMemo(() => parseData(node.attrs.data), [node.attrs.data]);
  const [editing, setEditing] = useState(false);

  const maxVal = Math.max(1, ...data.map((d) => Math.max(0, Number(d.value) || 0)));
  const total = Math.max(
    1,
    data.reduce((sum, d) => sum + Math.max(0, Number(d.value) || 0), 0),
  );

  const setData = (next: ChartDatum[]) => {
    updateAttributes({ data: JSON.stringify(next) });
  };

  return (
    <NodeViewWrapper
      contentEditable={false}
      className={cn(
        'my-4 rounded-lg border bg-white p-4 shadow-sm',
        selected ? 'border-indigo-500 ring-1 ring-indigo-200' : 'border-slate-200',
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
        <div className="flex items-center gap-1 print:hidden">
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setEditing((prev) => !prev)}>
            <PencilIcon className="mr-1 size-3" />
            {editing ? 'Done' : 'Edit data'}
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-7 text-rose-600" onClick={() => deleteNode()}>
            <Trash2Icon className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* SVG Rendering */}
      {chartType === 'bar' && (
        <svg viewBox="0 0 460 200" className="h-auto w-full max-w-xl" role="img" aria-label={title}>
          <line x1="40" y1="165" x2="440" y2="165" stroke="#cbd5e1" strokeWidth="1" />
          {data.map((d, idx) => {
            const slot = 380 / data.length;
            const barW = Math.min(48, slot * 0.6);
            const h = (Math.max(0, Number(d.value) || 0) / maxVal) * 135;
            const x = 50 + idx * slot + (slot - barW) / 2;
            const y = 165 - h;
            return (
              <g key={`${d.label}-${idx}`}>
                <rect x={x} y={y} width={barW} height={h} rx="4" fill={PALETTE[idx % PALETTE.length]} />
                <text x={x + barW / 2} y={Math.max(14, y - 5)} textAnchor="middle" fontSize="10" fill="#334155">
                  {d.value}
                </text>
                <text x={x + barW / 2} y="182" textAnchor="middle" fontSize="10" fill="#64748b">
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}

      {chartType === 'line' && (
        <svg viewBox="0 0 460 200" className="h-auto w-full max-w-xl" role="img" aria-label={title}>
          <line x1="40" y1="165" x2="440" y2="165" stroke="#cbd5e1" strokeWidth="1" />
          <polyline
            fill="none"
            stroke="#4f46e5"
            strokeWidth="2.5"
            points={data
              .map((d, idx) => {
                const x = data.length === 1 ? 240 : 55 + (idx * 370) / (data.length - 1);
                const y = 165 - (Math.max(0, Number(d.value) || 0) / maxVal) * 135;
                return `${x},${y}`;
              })
              .join(' ')}
          />
          {data.map((d, idx) => {
            const x = data.length === 1 ? 240 : 55 + (idx * 370) / (data.length - 1);
            const y = 165 - (Math.max(0, Number(d.value) || 0) / maxVal) * 135;
            return (
              <g key={`${d.label}-${idx}`}>
                <circle cx={x} cy={y} r="4" fill="#4f46e5" />
                <text x={x} y={Math.max(14, y - 8)} textAnchor="middle" fontSize="10" fill="#334155">
                  {d.value}
                </text>
                <text x={x} y="182" textAnchor="middle" fontSize="10" fill="#64748b">
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}

      {chartType === 'pie' && (
        <div className="flex flex-wrap items-center gap-6">
          <svg viewBox="0 0 180 180" className="size-40 shrink-0" role="img" aria-label={title}>
            {(() => {
              let startAngle = -Math.PI / 2;
              return data.map((d, idx) => {
                const value = Math.max(0, Number(d.value) || 0);
                const slice = (value / total) * Math.PI * 2;
                const endAngle = startAngle + slice;
                const x1 = 90 + 75 * Math.cos(startAngle);
                const y1 = 90 + 75 * Math.sin(startAngle);
                const x2 = 90 + 75 * Math.cos(endAngle);
                const y2 = 90 + 75 * Math.sin(endAngle);
                const largeArc = slice > Math.PI ? 1 : 0;
                const pathData = `M 90 90 L ${x1} ${y1} A 75 75 0 ${largeArc} 1 ${x2} ${y2} Z`;
                startAngle = endAngle;
                return <path key={`${d.label}-${idx}`} d={pathData} fill={PALETTE[idx % PALETTE.length]} stroke="#fff" strokeWidth="1.5" />;
              });
            })()}
          </svg>
          <ul className="space-y-1 text-xs text-slate-700">
            {data.map((d, idx) => (
              <li key={`${d.label}-${idx}`} className="flex items-center gap-2">
                <span className="size-2.5 rounded-sm" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                <span>{d.label}:</span>
                <span className="font-semibold">
                  {d.value} ({Math.round(((Number(d.value) || 0) / total) * 100)}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {editing && (
        <div className="mt-4 space-y-2 border-t pt-3 print:hidden">
          <div className="flex flex-wrap gap-2">
            <Input
              value={title}
              onChange={(e) => updateAttributes({ title: e.target.value })}
              placeholder="Chart title"
              className="h-7 max-w-[200px] text-xs"
            />
            <ThemedSelect
              ariaLabel="Chart type"
              value={chartType}
              onValueChange={(v) => updateAttributes({ chartType: v as ChartKind })}
              className="h-7 w-28"
              options={[
                { value: 'bar', label: 'Bar Chart' },
                { value: 'line', label: 'Line Chart' },
                { value: 'pie', label: 'Pie Chart' },
              ]}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setData([...data, { label: `Item ${data.length + 1}`, value: 25 }])}
            >
              <PlusIcon className="mr-1 size-3" /> Add row
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {data.map((d, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <Input
                  value={d.label}
                  onChange={(e) => {
                    const next = data.slice();
                    next[idx] = { ...d, label: e.target.value };
                    setData(next);
                  }}
                  className="h-7 text-xs"
                />
                <Input
                  type="number"
                  value={d.value}
                  onChange={(e) => {
                    const next = data.slice();
                    next[idx] = { ...d, value: Number(e.target.value) || 0 };
                    setData(next);
                  }}
                  className="h-7 w-20 text-xs"
                />
                {data.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 text-rose-500"
                    onClick={() => setData(data.filter((_, i) => i !== idx))}
                  >
                    <Trash2Icon className="size-3" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
};
