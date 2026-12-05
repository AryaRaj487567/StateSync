import { useEffect, useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import { WorkspaceState } from '@statesync/shared';
import { api } from '../services/api';
import { useAppStore } from '../stores/useAppStore';

interface SnapshotItem {
  id: string;
  revision: number;
  label: string;
  deviceId: string;
  createdAt: string;
  state: WorkspaceState;
}

interface MutationLogItem {
  mutationId: string;
  deviceId: string;
  baseRevision: number;
  resultingRevision: number;
  opType: string;
  targetPath: string;
  status: string;
  createdAt: string;
}

export function StateHistoryPage() {
  const { activeWorkspaceId, openWorkspace, addToast } = useAppStore();
  const [snapshots, setSnapshots] = useState<SnapshotItem[]>([]);
  const [mutations, setMutations] = useState<MutationLogItem[]>([]);
  const [selectedSnapshot, setSelectedSnapshot] = useState<SnapshotItem | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHistory = async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const res = await api.workspaces.history(activeWorkspaceId);
      setSnapshots(res.snapshots);
      setMutations(res.mutations);
      if (res.snapshots.length > 0 && !selectedSnapshot) {
        setSelectedSnapshot(res.snapshots[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, [activeWorkspaceId]);

  const handleRestore = async (snapshotId: string) => {
    if (!activeWorkspaceId) return;
    const res = await api.workspaces.restore(activeWorkspaceId, snapshotId);
    await openWorkspace(activeWorkspaceId);
    await loadHistory();
    addToast({
      type: 'success',
      title: `Restored to rev ${res.restoredFromRevision}`,
      description: `Created non-destructive new revision ${res.revision}.`,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">State Timeline &amp; Time Travel</h1>
        <p className="text-xs text-slate-400">
          Inspect historical snapshots and restore any previous version as a new revision without
          destroying history.
        </p>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-900/60" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Snapshots List */}
          <div className="space-y-3 lg:col-span-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Snapshots ({snapshots.length})
            </h2>
            {snapshots.map((snap) => {
              const dashCount = snap.state?.dashboards?.length ?? 0;
              const widgetCount =
                snap.state?.dashboards?.reduce((acc, d) => acc + d.widgets.length, 0) ?? 0;

              return (
                <div
                  key={snap.id}
                  onClick={() => setSelectedSnapshot(snap)}
                  className={`flex cursor-pointer flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 transition ${
                    selectedSnapshot?.id === snap.id
                      ? 'border-cyan-500/60 bg-[#101a33]'
                      : 'border-slate-800 bg-[#0c1222] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-blue-500/15 p-2 text-cyan-400">
                      <History className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-cyan-300">
                          rev {snap.revision}
                        </span>
                        <span className="text-sm font-semibold text-white">{snap.label}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {dashCount} dashboard(s) • {widgetCount} widget(s) • Device {snap.deviceId}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                        {new Date(snap.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleRestore(snap.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore Version
                  </button>
                </div>
              );
            })}
          </div>

          {/* Snapshot Inspector + Mutation Feed */}
          <div className="space-y-4">
            {selectedSnapshot && (
              <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Preview: rev {selectedSnapshot.revision}
                </h3>
                <div className="mt-3 space-y-2 text-xs text-slate-300">
                  <p>
                    <span className="text-slate-500">Workflow Stage:</span>{' '}
                    {selectedSnapshot.state?.workflow?.stage}
                  </p>
                  <p>
                    <span className="text-slate-500">Selected Widget:</span>{' '}
                    {selectedSnapshot.state?.selectedWidgetId || 'None'}
                  </p>
                  <p>
                    <span className="text-slate-500">Global Notes:</span>{' '}
                    {selectedSnapshot.state?.drafts?.globalNotes || '(empty)'}
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Recent Server Mutations
              </h3>
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                {mutations.map((m) => (
                  <div
                    key={m.mutationId}
                    className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5 text-[11px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-cyan-300">{m.opType}</span>
                      <span className="font-mono text-slate-400">
                        rev {m.baseRevision} → {m.resultingRevision}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-slate-500">{m.targetPath}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
