import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, Layers, RotateCcw, Workflow } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';

export function ResumeWorkspacePage() {
  const navigate = useNavigate();
  const { activeWorkspaceName, workspaceState, serverRevision, deviceId } = useAppStore();

  const activeDashboard =
    workspaceState.dashboards.find((d) => d.id === workspaceState.activeDashboardId) ||
    workspaceState.dashboards[0];
  const selectedWidget = activeDashboard?.widgets.find(
    (w) => w.id === workspaceState.selectedWidgetId
  );

  const targetRoute =
    workspaceState.navigation.currentRoute &&
    workspaceState.navigation.currentRoute !== '/resume'
      ? workspaceState.navigation.currentRoute
      : '/editor';

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-[#0d172f] to-[#0a1020] p-8 shadow-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Workspace restored successfully
        </div>

        <h1 className="mt-4 text-3xl font-extrabold text-white">Pick up right where you left off</h1>
        <p className="mt-2 text-sm text-slate-400">
          StateSync reconstructed your operational context from revision{' '}
          <span className="font-mono text-cyan-300">{serverRevision}</span>.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Layers className="h-4 w-4 text-blue-400" />
              Active Dashboard &amp; Selection
            </div>
            <p className="mt-2 text-sm font-bold text-white">{activeWorkspaceName}</p>
            <p className="mt-1 text-xs text-slate-400">
              Dashboard: <span className="text-slate-200">{activeDashboard?.name}</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Selected Widget:{' '}
              <span className="text-cyan-300">{selectedWidget?.title || 'None'}</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Workflow className="h-4 w-4 text-cyan-400" />
              Workflow &amp; Viewport Anchor
            </div>
            <p className="mt-2 text-sm font-bold text-white">
              Stage: {workspaceState.workflow.stage.replace('_', ' ')}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Project: <span className="text-slate-200">{workspaceState.workflow.projectName}</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Scroll Offset: <span className="font-mono">{workspaceState.viewport.scrollY}px</span>
            </p>
          </div>
        </div>

        {workspaceState.drafts.globalNotes && (
          <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <FileText className="h-4 w-4" />
              Recovered Unsaved Draft Notes
            </div>
            <p className="mt-1.5 text-xs text-slate-300">{workspaceState.drafts.globalNotes}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
          <span className="font-mono text-[11px] text-slate-500">
            Current Device: {deviceId} • Last Source: {workspaceState.lastDeviceId}
          </span>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/workflow')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/50"
            >
              Open Workflow
            </button>
            <button
              onClick={() => navigate(targetRoute)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-500/20 hover:brightness-110"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reconstruct Workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
