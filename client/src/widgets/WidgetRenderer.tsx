import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { WidgetItem } from '@statesync/shared';

interface WidgetRendererProps {
  widget: WidgetItem;
  dashboardId: string;
  onPatchWidget: (patch: Partial<WidgetItem>, fieldKey: string, debounceMs?: number) => void;
}

function safeEvalArithmetic(expr: string): string {
  const sanitized = expr.replace(/[^0-9+\-*/().\s]/g, '').trim();
  if (!sanitized) return '0';
  try {
    // Safe arithmetic-only evaluation using Function after strict regex allowlist
    const fn = new Function(`"use strict"; return (${sanitized});`);
    const result = fn();
    if (typeof result === 'number' && Number.isFinite(result)) {
      return String(Math.round(result * 10000) / 10000);
    }
    return 'Error';
  } catch {
    return 'Error';
  }
}

const PIE_COLORS = ['#3b82f6', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b'];

export function WidgetRenderer({ widget, onPatchWidget }: WidgetRendererProps) {
  const [newTaskText, setNewTaskText] = useState('');

  switch (widget.type) {
    case 'kpi_card':
      return (
        <div className="flex h-full flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">{widget.subtitle || 'Metric'}</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-white">
              {widget.kpiValue || '0'}
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: widget.color }}
            />
            <span className="text-xs font-medium text-cyan-300">
              {widget.kpiDelta || 'Live telemetry'}
            </span>
          </div>
        </div>
      );

    case 'line_chart':
      return (
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={widget.chartData || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1222',
                  borderColor: 'rgba(59,130,246,0.35)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={widget.color || '#3b82f6'}
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="secondary"
                stroke="#06b6d4"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );

    case 'bar_chart':
      return (
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={widget.chartData || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1222',
                  borderColor: 'rgba(59,130,246,0.35)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="value" fill={widget.color || '#06b6d4'} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      );

    case 'pie_chart':
      return (
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={widget.chartData || []}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={36}
                outerRadius={62}
                paddingAngle={3}
              >
                {(widget.chartData || []).map((_, index) => (
                  <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1222',
                  borderColor: 'rgba(59,130,246,0.35)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );

    case 'text_editor':
    case 'notes':
      return (
        <textarea
          value={widget.draftText ?? ''}
          onChange={(e) =>
            onPatchWidget({ draftText: e.target.value }, 'draftText', 350)
          }
          placeholder="Type unsaved notes or draft copy... automatically captured by StateSync"
          className="h-36 w-full resize-none rounded-lg border border-slate-700/60 bg-slate-950/60 p-2.5 text-xs leading-relaxed text-slate-200 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
        />
      );

    case 'task_checklist': {
      const tasks = widget.tasks || [];
      return (
        <div className="flex flex-col gap-2">
          <div className="max-h-28 space-y-1.5 overflow-y-auto pr-1">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2 rounded-md bg-slate-950/50 px-2 py-1.5 text-xs"
              >
                <button
                  onClick={() => {
                    const updated = tasks.map((t) =>
                      t.id === task.id ? { ...t, done: !t.done } : t
                    );
                    onPatchWidget({ tasks: updated }, 'tasks');
                  }}
                  className="flex items-center gap-2 text-left"
                >
                  {task.done ? (
                    <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <Square className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  )}
                  <span className={task.done ? 'text-slate-500 line-through' : 'text-slate-200'}>
                    {task.text}
                  </span>
                </button>
                <button
                  onClick={() => {
                    onPatchWidget(
                      { tasks: tasks.filter((t) => t.id !== task.id) },
                      'tasks'
                    );
                  }}
                  className="text-slate-500 hover:text-rose-400"
                  aria-label="Remove task"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTaskText.trim()) return;
              const updated = [
                ...tasks,
                { id: `t-${Date.now()}`, text: newTaskText.trim(), done: false },
              ];
              onPatchWidget({ tasks: updated }, 'tasks');
              setNewTaskText('');
            }}
            className="flex gap-1.5"
          >
            <input
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add task..."
              className="flex-1 rounded-md border border-slate-700/60 bg-slate-950/60 px-2 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-blue-600/80 px-2 py-1 text-xs font-medium text-white hover:bg-blue-500"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      );
    }

    case 'calculator':
      return (
        <div className="space-y-2.5">
          <input
            value={widget.calcExpression || ''}
            onChange={(e) => {
              const expr = e.target.value;
              const result = safeEvalArithmetic(expr);
              onPatchWidget(
                { calcExpression: expr, calcResult: result },
                'calcExpression',
                300
              );
            }}
            placeholder="e.g. 1250 * 24"
            className="w-full rounded-lg border border-slate-700/60 bg-slate-950/70 px-3 py-2 font-mono text-sm text-cyan-300 focus:border-blue-500 focus:outline-none"
          />
          <div className="flex items-center justify-between rounded-lg bg-slate-950/50 px-3 py-2">
            <span className="text-xs text-slate-400">Result</span>
            <span className="font-mono text-lg font-bold text-white">
              {widget.calcResult ?? '0'}
            </span>
          </div>
        </div>
      );

    case 'progress_tracker': {
      const val = widget.progressValue ?? 0;
      const target = widget.progressTarget ?? 100;
      const pct = Math.min(100, Math.max(0, Math.round((val / Math.max(1, target)) * 100)));
      return (
        <div className="space-y-3">
          <div className="flex items-end justify-between">
            <span className="text-2xl font-bold text-white">{pct}%</span>
            <span className="text-xs text-slate-400">
              {val} / {target}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: widget.color || '#10b981' }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={target}
            value={val}
            onChange={(e) =>
              onPatchWidget({ progressValue: Number(e.target.value) }, 'progressValue', 250)
            }
            className="w-full accent-cyan-400"
          />
        </div>
      );
    }

    case 'data_table':
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2 font-medium">Metric</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(widget.tableRows || []).map((row) => (
                <tr key={row.id}>
                  <td className="py-2 text-slate-200">{row.metric}</td>
                  <td className="py-2">
                    <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-[11px] text-cyan-300">
                      {row.status}
                    </span>
                  </td>
                  <td className="py-2 text-right font-mono text-slate-300">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    default:
      return <p className="text-xs text-slate-400">Unsupported widget</p>;
  }
}
