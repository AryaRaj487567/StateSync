import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, GitMerge } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';

export function ConflictCenterPage() {
  const { conflicts, refreshConflicts, resolveConflict } = useAppStore();
  const [mergeInputs, setMergeInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    void refreshConflicts();
  }, [refreshConflicts]);

  const unresolved = conflicts.filter((c) => c.status === 'unresolved');
  const resolved = conflicts.filter((c) => c.status !== 'unresolved');

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Conflict Resolution Center</h1>
          <p className="text-xs text-slate-400">
            Conflicting concurrent edits are never silently discarded. Compare and resolve both versions.
          </p>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-xs text-slate-300">
          {unresolved.length} Unresolved
        </span>
      </div>

      {unresolved.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-8 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
          <h3 className="mt-3 text-base font-bold text-white">No unresolved conflicts</h3>
          <p className="mt-1 text-xs text-slate-400">
            All concurrent edits have been fast-forwarded or automatically merged cleanly.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {unresolved.map((conflict) => {
            const localStr =
              typeof conflict.localValue === 'string'
                ? conflict.localValue
                : JSON.stringify(conflict.localValue, null, 2);
            const remoteStr =
              typeof conflict.remoteValue === 'string'
                ? conflict.remoteValue
                : JSON.stringify(conflict.remoteValue, null, 2);

            return (
              <div
                key={conflict.conflictId}
                className="rounded-2xl border border-rose-500/35 bg-[#0c1222] p-5 shadow-xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                    <span className="font-mono text-xs font-bold text-white">
                      {conflict.fieldPath}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                    <span>Base rev {conflict.baseRevision}</span>
                    <span>Server rev {conflict.serverRevision}</span>
                    <span>{new Date(conflict.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                      Incoming Local Version ({conflict.localDeviceName || conflict.localDeviceId})
                    </p>
                    <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-slate-200">
                      {localStr}
                    </pre>
                    <button
                      onClick={() => void resolveConflict(conflict.conflictId, 'resolved_local')}
                      className="mt-4 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      Keep Local Version
                    </button>
                  </div>

                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                      Canonical Remote Version ({conflict.remoteDeviceName || conflict.remoteDeviceId})
                    </p>
                    <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-slate-200">
                      {remoteStr}
                    </pre>
                    <button
                      onClick={() => void resolveConflict(conflict.conflictId, 'resolved_remote')}
                      className="mt-4 rounded-lg bg-cyan-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500"
                    >
                      Keep Remote Version
                    </button>
                  </div>
                </div>

                {/* Manual Merge */}
                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                    <GitMerge className="h-3.5 w-3.5 text-purple-400" />
                    Manual Merge
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      value={mergeInputs[conflict.conflictId] ?? `${localStr} / ${remoteStr}`}
                      onChange={(e) =>
                        setMergeInputs((prev) => ({
                          ...prev,
                          [conflict.conflictId]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none"
                    />
                    <button
                      onClick={() =>
                        void resolveConflict(
                          conflict.conflictId,
                          'resolved_merged',
                          mergeInputs[conflict.conflictId] ?? `${localStr} / ${remoteStr}`
                        )
                      }
                      className="rounded-lg bg-purple-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-purple-500"
                    >
                      Apply Merged
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Conflict History */}
      {resolved.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-300">Resolved Conflict History</h2>
          <div className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-[#0c1222]">
            {resolved.map((c) => (
              <div key={c.conflictId} className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
                <div>
                  <span className="font-mono font-semibold text-white">{c.fieldPath}</span>
                  <span className="ml-2 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                    {c.status.replace('resolved_', '').toUpperCase()}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  Resolved {c.resolvedAt ? new Date(c.resolvedAt).toLocaleString() : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
