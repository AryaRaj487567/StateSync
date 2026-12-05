import { CheckCircle2, ChevronLeft, ChevronRight, Rocket } from 'lucide-react';
import { WidgetType, WorkflowStage } from '@statesync/shared';
import { useAppStore } from '../stores/useAppStore';
import { useNavigate } from 'react-router-dom';

const STAGES: Array<{ id: WorkflowStage; title: string; subtitle: string }> = [
  { id: 'project_details', title: '1. Project Details', subtitle: 'Name & audience' },
  { id: 'dashboard_layout', title: '2. Dashboard Layout', subtitle: 'Grid structure' },
  { id: 'widget_configuration', title: '3. Widget Config', subtitle: 'Select modules' },
  { id: 'data_configuration', title: '4. Data Config', subtitle: 'Streams & refresh' },
  { id: 'review_publish', title: '5. Review & Publish', subtitle: 'Finalize workspace' },
];

const WIDGET_TYPES: Array<{ id: WidgetType; label: string }> = [
  { id: 'line_chart', label: 'Line Chart' },
  { id: 'bar_chart', label: 'Bar Chart' },
  { id: 'pie_chart', label: 'Pie Chart' },
  { id: 'kpi_card', label: 'KPI Card' },
  { id: 'task_checklist', label: 'Task Checklist' },
  { id: 'notes', label: 'Notes' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'progress_tracker', label: 'Progress Tracker' },
];

export function WorkflowWizardPage() {
  const navigate = useNavigate();
  const { workspaceState, applyLocalMutation, addToast } = useAppStore();
  const wf = workspaceState.workflow;

  const currentIndex = STAGES.findIndex((s) => s.id === wf.stage);

  const patchWorkflow = (patch: Partial<typeof wf>, debounceMs = 0) => {
    applyLocalMutation({
      opType: 'UPDATE_WORKFLOW',
      targetPath: 'workflow',
      payload: patch,
      fieldChanges: Object.entries(patch).map(([k, v]) => ({
        path: `workflow.${k}`,
        newValue: v,
      })),
      debounceMs,
    });
  };

  const goToStage = (nextStage: WorkflowStage) => {
    const completed = new Set(wf.completedStages);
    completed.add(wf.stage);
    patchWorkflow({
      stage: nextStage,
      completedStages: Array.from(completed),
    });
  };

  const handlePublish = () => {
    patchWorkflow({
      isPublished: true,
      completedStages: STAGES.map((s) => s.id),
    });
    addToast({
      type: 'success',
      title: 'Workflow published',
      description: 'Configuration synced across all your devices.',
    });
    navigate('/editor');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Multi-Stage Dashboard Workflow</h1>
        <p className="text-xs text-slate-400">
          Leave at any stage on one device and resume with all unsaved inputs intact on another.
        </p>
      </div>

      {/* Stage Stepper */}
      <div className="grid gap-2 sm:grid-cols-5">
        {STAGES.map((stage, idx) => {
          const isCurrent = stage.id === wf.stage;
          const isDone = wf.completedStages.includes(stage.id);
          return (
            <button
              key={stage.id}
              onClick={() => goToStage(stage.id)}
              className={`rounded-xl border p-3 text-left transition ${
                isCurrent
                  ? 'border-cyan-400 bg-blue-600/20 text-white'
                  : isDone
                    ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300'
                    : 'border-slate-800 bg-[#0c1222] text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold">{stage.title}</span>
                {isDone && idx !== currentIndex && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                )}
              </div>
              <p className="mt-1 text-[10px] opacity-75">{stage.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Active Stage Content */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-6">
        {wf.stage === 'project_details' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Stage 1: Project Details</h2>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Project Name</label>
              <input
                value={wf.projectName}
                onChange={(e) => patchWorkflow({ projectName: e.target.value }, 250)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Description</label>
              <textarea
                value={wf.projectDescription}
                onChange={(e) => patchWorkflow({ projectDescription: e.target.value }, 250)}
                rows={3}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Target Audience
              </label>
              <input
                value={wf.targetAudience}
                onChange={(e) => patchWorkflow({ targetAudience: e.target.value }, 250)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {wf.stage === 'dashboard_layout' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Stage 2: Dashboard Layout Preset</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['analytics', 'operations', 'executive', 'custom'] as const).map((preset) => (
                <button
                  key={preset}
                  onClick={() => patchWorkflow({ layoutPreset: preset })}
                  className={`rounded-xl border p-4 text-left capitalize transition ${
                    wf.layoutPreset === preset
                      ? 'border-cyan-400 bg-cyan-500/10 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <p className="text-sm font-bold">{preset} Layout</p>
                  <p className="mt-1 text-xs opacity-75">
                    Optimized grid density for {preset} telemetry.
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {wf.stage === 'widget_configuration' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Stage 3: Widget Configuration</h2>
            <p className="text-xs text-slate-400">
              Select the widget modules to include in your workspace pipeline.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
              {WIDGET_TYPES.map((wt) => {
                const selected = wf.selectedWidgetTypes.includes(wt.id);
                return (
                  <button
                    key={wt.id}
                    onClick={() => {
                      const next = selected
                        ? wf.selectedWidgetTypes.filter((id) => id !== wt.id)
                        : [...wf.selectedWidgetTypes, wt.id];
                      patchWorkflow({ selectedWidgetTypes: next });
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {wt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {wf.stage === 'data_configuration' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Stage 4: Data Configuration</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {(['sample', 'realtime_stream', 'manual_csv'] as const).map((src) => (
                <button
                  key={src}
                  onClick={() => patchWorkflow({ dataSourceType: src })}
                  className={`rounded-xl border p-3.5 text-left text-xs font-semibold transition ${
                    wf.dataSourceType === src
                      ? 'border-cyan-400 bg-cyan-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400'
                  }`}
                >
                  {src.replace('_', ' ').toUpperCase()}
                </button>
              ))}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Refresh Interval (seconds): {wf.refreshIntervalSec}s
              </label>
              <input
                type="range"
                min={5}
                max={120}
                step={5}
                value={wf.refreshIntervalSec}
                onChange={(e) => patchWorkflow({ refreshIntervalSec: Number(e.target.value) }, 200)}
                className="w-full accent-cyan-400"
              />
            </div>
          </div>
        )}

        {wf.stage === 'review_publish' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">Stage 5: Review &amp; Publish</h2>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs space-y-2">
              <p>
                <span className="text-slate-400">Project:</span>{' '}
                <span className="font-semibold text-white">{wf.projectName}</span>
              </p>
              <p>
                <span className="text-slate-400">Audience:</span>{' '}
                <span className="text-slate-200">{wf.targetAudience}</span>
              </p>
              <p>
                <span className="text-slate-400">Layout Preset:</span>{' '}
                <span className="capitalize text-cyan-300">{wf.layoutPreset}</span>
              </p>
              <p>
                <span className="text-slate-400">Widgets Selected:</span>{' '}
                <span className="text-slate-200">{wf.selectedWidgetTypes.join(', ')}</span>
              </p>
              <p>
                <span className="text-slate-400">Data Source:</span>{' '}
                <span className="text-slate-200">
                  {wf.dataSourceType} ({wf.refreshIntervalSec}s)
                </span>
              </p>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
          <button
            disabled={currentIndex <= 0}
            onClick={() => goToStage(STAGES[currentIndex - 1].id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          {currentIndex < STAGES.length - 1 ? (
            <button
              onClick={() => goToStage(STAGES[currentIndex + 1].id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Next Stage
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handlePublish}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2 text-xs font-bold text-white hover:brightness-110"
            >
              <Rocket className="h-4 w-4" />
              Publish &amp; Open Editor
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
