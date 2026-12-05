import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Copy,
  FolderPlus,
  Layers,
  PenTool,
  RotateCcw,
  Trash2,
  Workflow,
} from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';

export function WorkspaceDashboardPage() {
  const navigate = useNavigate();
  const {
    workspaces,
    activeWorkspaceId,
    activeWorkspaceName,
    workspaceState,
    serverRevision,
    openWorkspace,
    createWorkspace,
    deleteWorkspace,
    applyLocalMutation,
  } = useAppStore();

  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const activeDashboard =
    workspaceState.dashboards.find((d) => d.id === workspaceState.activeDashboardId) ||
    workspaceState.dashboards[0];
  const selectedWidget = activeDashboard?.widgets.find(
    (w) => w.id === workspaceState.selectedWidgetId
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await createWorkspace(newName.trim(), 'Created from Workspace Dashboard', 'default');
      setNewName('');
      navigate('/editor');
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicateDashboard = () => {
    if (!activeDashboard) return;
    const copyId = `dash-${Date.now()}`;
    const duplicated = {
      ...JSON.parse(JSON.stringify(activeDashboard)),
      id: copyId,
      name: `${activeDashboard.name} (Copy)`,
      updatedAt: Date.now(),
    };
    applyLocalMutation({
      opType: 'ADD_DASHBOARD',
      targetPath: 'dashboards',
      payload: { dashboard: duplicated },
      recordUndo: 'Duplicate dashboard',
    });
    navigate('/editor');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Workspace Command</h1>
          <p className="text-xs text-slate-400">
            Manage cross-device workspaces and resume your exact operational flow.
          </p>
        </div>

        <form onSubmit={(e) => void handleCreate(e)} className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New workspace name..."
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Workspace
          </button>
        </form>
      </div>

      {/* Resume Workspace Highlight Card */}
      <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-[#0c152b] via-[#0c1222] to-[#081526] p-6 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-300">
              <RotateCcw className="h-3 w-3" />
              Active Operational Context (rev {serverRevision})
            </span>
            <h2 className="text-xl font-bold text-white">{activeWorkspaceName}</h2>
            <p className="max-w-2xl text-xs text-slate-300">
              You were editing <span className="font-semibold text-cyan-300">{activeDashboard?.name}</span>
              {selectedWidget ? (
                <>
                  {' '}
                  with widget <span className="font-semibold text-white">{selectedWidget.title}</span> selected
                </>
              ) : null}
              , at workflow stage{' '}
              <span className="font-mono text-blue-300">
                {workspaceState.workflow.stage.replace('_', ' ')}
              </span>
              .
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/editor')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <PenTool className="h-3.5 w-3.5" />
              Resume in Editor
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => navigate('/workflow')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/50"
            >
              <Workflow className="h-3.5 w-3.5" />
              Resume Workflow
            </button>
            <button
              onClick={handleDuplicateDashboard}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs font-medium text-slate-300 hover:border-slate-600"
            >
              <Copy className="h-3.5 w-3.5" />
              Duplicate Dashboard
            </button>
          </div>
        </div>
      </div>

      {/* All Workspaces Grid */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-300">Your Workspaces</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((ws) => {
            const isActive = ws.id === activeWorkspaceId;
            return (
              <div
                key={ws.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                  isActive
                    ? 'border-cyan-500/50 bg-[#101930]'
                    : 'border-slate-800 bg-[#0c1222] hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-cyan-400" />
                      <h4 className="font-semibold text-white">{ws.name}</h4>
                    </div>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                      rev {ws.revision}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {ws.description || 'Cross-device StateSync workspace'}
                  </p>
                  <div className="mt-3 space-y-1 text-[11px] text-slate-500">
                    <p>Route: {ws.currentRoute || '/editor'}</p>
                    <p>Workflow: {ws.workflowStage || 'project_details'}</p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-3">
                  <button
                    onClick={() => void openWorkspace(ws.id).then(() => navigate('/editor'))}
                    className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    {isActive ? 'Open Editor →' : 'Switch & Restore →'}
                  </button>
                  {workspaces.length > 1 && (
                    <button
                      onClick={() => void deleteWorkspace(ws.id)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                      title="Delete workspace"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
