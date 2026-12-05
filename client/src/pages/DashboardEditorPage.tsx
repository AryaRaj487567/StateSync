import { useEffect, useRef, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Camera,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { WidgetItem, WidgetType } from '@statesync/shared';
import { useAppStore } from '../stores/useAppStore';
import { WidgetRenderer } from '../widgets/WidgetRenderer';
import { api } from '../services/api';

const WIDGET_CATALOG: Array<{ type: WidgetType; label: string; defaultColor: string }> = [
  { type: 'kpi_card', label: 'KPI Card', defaultColor: '#3b82f6' },
  { type: 'line_chart', label: 'Line Chart', defaultColor: '#3b82f6' },
  { type: 'bar_chart', label: 'Bar Chart', defaultColor: '#06b6d4' },
  { type: 'pie_chart', label: 'Pie Chart', defaultColor: '#8b5cf6' },
  { type: 'text_editor', label: 'Text Editor', defaultColor: '#06b6d4' },
  { type: 'notes', label: 'Notes', defaultColor: '#f59e0b' },
  { type: 'task_checklist', label: 'Task Checklist', defaultColor: '#10b981' },
  { type: 'data_table', label: 'Data Table', defaultColor: '#3b82f6' },
  { type: 'calculator', label: 'Calculator', defaultColor: '#ec4899' },
  { type: 'progress_tracker', label: 'Progress Tracker', defaultColor: '#10b981' },
];

const COLOR_SWATCHES = ['#3b82f6', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];

function SortableWidgetCard({
  widget,
  dashboardId,
  isSelected,
  previewMode,
  onSelect,
  onPatchWidget,
  onRemove,
}: {
  widget: WidgetItem;
  dashboardId: string;
  isSelected: boolean;
  previewMode: boolean;
  onSelect: () => void;
  onPatchWidget: (patch: Partial<WidgetItem>, fieldKey: string, debounceMs?: number) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.id,
    disabled: previewMode,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-widget-id={widget.id}
      onClick={onSelect}
      className={`group relative flex flex-col rounded-2xl border bg-[#0c1222]/95 p-4 transition ${
        widget.w >= 2 ? 'md:col-span-2' : ''
      } ${isDragging ? 'z-30 opacity-80 shadow-2xl ring-2 ring-cyan-400' : ''} ${
        isSelected && !previewMode
          ? 'border-cyan-400/70 ring-2 ring-cyan-500/20'
          : 'border-slate-800/90 hover:border-slate-700'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {!previewMode && (
            <button
              {...attributes}
              {...listeners}
              className="cursor-grab rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-300 active:cursor-grabbing"
              aria-label="Drag widget"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: widget.color }}
          />
          <h3 className="truncate text-sm font-semibold text-white">{widget.title}</h3>
        </div>

        {!previewMode && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="rounded p-1 text-slate-500 opacity-0 transition hover:bg-slate-800 hover:text-rose-400 group-hover:opacity-100"
            aria-label="Remove widget"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex-1">
        <WidgetRenderer widget={widget} dashboardId={dashboardId} onPatchWidget={onPatchWidget} />
      </div>
    </div>
  );
}

export function DashboardEditorPage() {
  const {
    activeWorkspaceId,
    workspaceState,
    applyLocalMutation,
    addToast,
  } = useAppStore();

  const [previewMode, setPreviewMode] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const restoredScrollRef = useRef(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const activeDashboard =
    workspaceState.dashboards.find((d) => d.id === workspaceState.activeDashboardId) ||
    workspaceState.dashboards[0];

  const selectedWidget = activeDashboard?.widgets.find(
    (w) => w.id === workspaceState.selectedWidgetId
  );

  // Restore scroll position / semantic anchor once on mount
  useEffect(() => {
    if (restoredScrollRef.current) return;
    restoredScrollRef.current = true;
    const targetY = workspaceState.viewport.scrollY || 0;
    const anchorId = workspaceState.viewport.semanticAnchor;
    setTimeout(() => {
      if (anchorId) {
        const el = document.querySelector(`[data-widget-id="${anchorId}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }
      if (targetY > 0) {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    }, 120);
  }, [workspaceState.viewport.scrollY, workspaceState.viewport.semanticAnchor]);

  // Capture scroll position with debounce
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        applyLocalMutation({
          opType: 'UPDATE_VIEWPORT',
          targetPath: 'viewport',
          payload: {
            scrollY: Math.round(window.scrollY),
            scrollX: Math.round(window.scrollX),
          },
          fieldChanges: [{ path: 'viewport.scrollY', newValue: Math.round(window.scrollY) }],
        });
      }, 600);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer) clearTimeout(timer);
    };
  }, [applyLocalMutation]);

  if (!activeDashboard) return null;

  const searchQuery = workspaceState.filters.searchQuery.toLowerCase();
  const typeFilter = workspaceState.filters.widgetTypeFilter;

  const visibleWidgets = activeDashboard.widgets.filter((w) => {
    const matchesSearch =
      !searchQuery ||
      w.title.toLowerCase().includes(searchQuery) ||
      (w.draftText || '').toLowerCase().includes(searchQuery);
    const matchesType = typeFilter === 'all' || w.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = activeDashboard.widgets.findIndex((w) => w.id === active.id);
    const newIdx = activeDashboard.widgets.findIndex((w) => w.id === over.id);
    if (oldIdx === -1 || newIdx === -1) return;
    const reordered = arrayMove(activeDashboard.widgets, oldIdx, newIdx);
    applyLocalMutation({
      opType: 'REORDER_WIDGETS',
      targetPath: `dashboards.${activeDashboard.id}.widgets`,
      payload: {
        dashboardId: activeDashboard.id,
        orderedIds: reordered.map((w) => w.id),
      },
      recordUndo: 'Reorder widgets',
    });
  };

  const handleAddWidget = (type: WidgetType, label: string, color: string) => {
    const newWidget: WidgetItem = {
      id: `w-${Date.now()}`,
      type,
      title: `New ${label}`,
      color,
      w: type === 'line_chart' || type === 'data_table' ? 2 : 1,
      h: 1,
      order: activeDashboard.widgets.length,
      subtitle: 'Custom metric',
      kpiValue: type === 'kpi_card' ? '100%' : undefined,
      kpiDelta: type === 'kpi_card' ? '+0.0%' : undefined,
      chartData:
        type === 'line_chart' || type === 'bar_chart' || type === 'pie_chart'
          ? [
              { label: 'A', value: 40, secondary: 25 },
              { label: 'B', value: 70, secondary: 55 },
              { label: 'C', value: 55, secondary: 48 },
            ]
          : undefined,
      tasks: type === 'task_checklist' ? [{ id: 't-init', text: 'First task', done: false }] : undefined,
      tableRows:
        type === 'data_table'
          ? [{ id: 'r-init', metric: 'Primary Node', status: 'Healthy', value: '12 ms' }]
          : undefined,
      calcExpression: type === 'calculator' ? '42 * 10' : undefined,
      calcResult: type === 'calculator' ? '420' : undefined,
      progressValue: type === 'progress_tracker' ? 50 : undefined,
      progressTarget: type === 'progress_tracker' ? 100 : undefined,
      draftText: type === 'notes' || type === 'text_editor' ? '' : undefined,
      updatedAt: Date.now(),
    };

    applyLocalMutation({
      opType: 'ADD_WIDGET',
      targetPath: `dashboards.${activeDashboard.id}.widgets`,
      payload: { dashboardId: activeDashboard.id, widget: newWidget },
      recordUndo: `Add ${label}`,
    });
    setAddMenuOpen(false);
  };

  const handlePatchWidget = (
    widgetId: string,
    patch: Partial<WidgetItem>,
    fieldKey: string,
    debounceMs = 0
  ) => {
    applyLocalMutation({
      opType: 'UPDATE_WIDGET',
      targetPath: `widget:${activeDashboard.id}:${widgetId}.${fieldKey}`,
      payload: { dashboardId: activeDashboard.id, widgetId, patch },
      fieldChanges: Object.entries(patch).map(([k, v]) => ({
        path: `widget:${activeDashboard.id}:${widgetId}.${k}`,
        newValue: v,
      })),
      debounceMs,
    });
  };

  const handleManualSnapshot = async () => {
    if (!activeWorkspaceId) return;
    try {
      await api.workspaces.createSnapshot(activeWorkspaceId, `Checkpoint (${activeDashboard.name})`);
      addToast({
        type: 'success',
        title: 'Snapshot created',
        description: 'Saved to State Timeline.',
      });
    } catch {
      addToast({ type: 'error', title: 'Failed to create snapshot' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-[#0c1222]/90 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {workspaceState.dashboards.map((dash) => (
            <button
              key={dash.id}
              onClick={() =>
                applyLocalMutation({
                  opType: 'SET_PATH',
                  targetPath: 'activeDashboardId',
                  payload: dash.id,
                  fieldChanges: [{ path: 'activeDashboardId', newValue: dash.id }],
                })
              }
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                dash.id === activeDashboard.id
                  ? 'bg-blue-600/25 text-cyan-300 ring-1 ring-blue-500/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {dash.name}
            </button>
          ))}
          <button
            onClick={() =>
              applyLocalMutation({
                opType: 'ADD_DASHBOARD',
                targetPath: 'dashboards',
                payload: {
                  dashboard: {
                    id: `dash-${Date.now()}`,
                    name: `Dashboard ${workspaceState.dashboards.length + 1}`,
                    description: 'Custom tab',
                    layoutMode: 'grid',
                    widgets: [],
                    updatedAt: Date.now(),
                  },
                },
                recordUndo: 'Add dashboard tab',
              })
            }
            className="rounded-xl border border-dashed border-slate-700 px-2.5 py-1.5 text-xs text-slate-400 hover:border-cyan-500 hover:text-cyan-300"
          >
            + Tab
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              value={workspaceState.filters.searchQuery}
              onChange={(e) =>
                applyLocalMutation({
                  opType: 'UPDATE_FILTERS',
                  targetPath: 'filters',
                  payload: { searchQuery: e.target.value },
                  fieldChanges: [{ path: 'filters.searchQuery', newValue: e.target.value }],
                  debounceMs: 250,
                })
              }
              placeholder="Filter widgets..."
              className="w-40 rounded-xl border border-slate-700/70 bg-slate-950 py-1.5 pl-8 pr-2.5 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="relative">
            <button
              onClick={() => setAddMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Widget
            </button>
            {addMenuOpen && (
              <div className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-slate-700 bg-[#0c1222] p-1.5 shadow-2xl">
                {WIDGET_CATALOG.map((item) => (
                  <button
                    key={item.type}
                    onClick={() => handleAddWidget(item.type, item.label, item.defaultColor)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800"
                  >
                    <span>{item.label}</span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.defaultColor }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => void handleManualSnapshot()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50"
          >
            <Camera className="h-3.5 w-3.5" />
            Snapshot
          </button>

          <button
            onClick={() => setPreviewMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50"
          >
            {previewMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {previewMode ? 'Edit' : 'Preview'}
          </button>
        </div>
      </div>

      {/* Main Editor Grid + Inspector */}
      <div className="grid gap-5 lg:grid-cols-4">
        <div className={previewMode ? 'lg:col-span-4' : 'lg:col-span-3'}>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={visibleWidgets.map((w) => w.id)} strategy={rectSortingStrategy}>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleWidgets.map((widget) => (
                  <SortableWidgetCard
                    key={widget.id}
                    widget={widget}
                    dashboardId={activeDashboard.id}
                    isSelected={workspaceState.selectedWidgetId === widget.id}
                    previewMode={previewMode}
                    onSelect={() => {
                      applyLocalMutation({
                        opType: 'SET_PATH',
                        targetPath: 'selectedWidgetId',
                        payload: widget.id,
                        fieldChanges: [
                          { path: 'selectedWidgetId', newValue: widget.id },
                          { path: 'viewport.semanticAnchor', newValue: widget.id },
                        ],
                      });
                    }}
                    onPatchWidget={(patch, fieldKey, debounceMs) =>
                      handlePatchWidget(widget.id, patch, fieldKey, debounceMs)
                    }
                    onRemove={() =>
                      applyLocalMutation({
                        opType: 'REMOVE_WIDGET',
                        targetPath: `dashboards.${activeDashboard.id}.widgets`,
                        payload: { dashboardId: activeDashboard.id, widgetId: widget.id },
                        recordUndo: `Remove ${widget.title}`,
                      })
                    }
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {visibleWidgets.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
              <p className="text-sm font-medium text-slate-400">
                No widgets match your filter. Click &ldquo;Add Widget&rdquo; to build your dashboard.
              </p>
            </div>
          )}
        </div>

        {/* Property Inspector & Global Draft Notes */}
        {!previewMode && (
          <aside className="space-y-4">
            <div className="rounded-2xl border border-slate-800/90 bg-[#0c1222]/95 p-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Widget Inspector
                </h3>
              </div>

              {selectedWidget ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-400">
                      Widget Title
                    </label>
                    <input
                      value={selectedWidget.title}
                      onChange={(e) =>
                        handlePatchWidget(selectedWidget.id, { title: e.target.value }, 'title', 250)
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
                      Accent Color
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          onClick={() =>
                            handlePatchWidget(selectedWidget.id, { color: hex }, 'color')
                          }
                          className={`h-6 w-6 rounded-full border-2 transition ${
                            selectedWidget.color === hex
                              ? 'scale-110 border-white'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Color ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-slate-400">
                      Column Span
                    </label>
                    <div className="flex gap-2">
                      {[1, 2].map((cols) => (
                        <button
                          key={cols}
                          onClick={() => handlePatchWidget(selectedWidget.id, { w: cols }, 'w')}
                          className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold ${
                            selectedWidget.w === cols
                              ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
                              : 'border-slate-700 text-slate-400'
                          }`}
                        >
                          {cols} Col{cols > 1 ? 's' : ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedWidget.type === 'kpi_card' && (
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        KPI Value
                      </label>
                      <input
                        value={selectedWidget.kpiValue || ''}
                        onChange={(e) =>
                          handlePatchWidget(
                            selectedWidget.id,
                            { kpiValue: e.target.value },
                            'kpiValue',
                            250
                          )
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-500">
                  Select any widget on the canvas to inspect and edit its synchronized properties.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800/90 bg-[#0c1222]/95 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Global Unsaved Draft Notes
              </h3>
              <textarea
                value={workspaceState.drafts.globalNotes}
                onChange={(e) =>
                  applyLocalMutation({
                    opType: 'UPDATE_DRAFTS',
                    targetPath: 'drafts',
                    payload: { globalNotes: e.target.value },
                    fieldChanges: [{ path: 'drafts.globalNotes', newValue: e.target.value }],
                    debounceMs: 300,
                  })
                }
                placeholder="Type workspace-wide draft notes here. Persists across refresh, offline mode, and devices..."
                className="mt-3 h-32 w-full resize-none rounded-xl border border-slate-700/70 bg-slate-950/70 p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
