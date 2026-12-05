import { Activity, Database, RefreshCw, ShieldAlert, Wifi } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';

function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'Unavailable';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DiagnosticsPage() {
  const {
    diagnostics,
    isOnline,
    syncStatus,
    deviceId,
    sessionId,
    flushMutationQueue,
    toggleSimulateSyncFailure,
  } = useAppStore();

  const metrics = [
    { label: 'Local Revision', value: `rev ${diagnostics.localRevision}` },
    { label: 'Server Revision', value: `rev ${diagnostics.serverRevision}` },
    { label: 'Pending Mutations', value: String(diagnostics.pendingCount) },
    { label: 'Acknowledged Mutations', value: String(diagnostics.acknowledgedCount) },
    {
      label: 'Last Sync Latency',
      value: diagnostics.lastLatencyMs !== null ? `${diagnostics.lastLatencyMs} ms` : '—',
    },
    { label: 'Payload Transferred', value: formatBytes(diagnostics.totalBytesTransferred) },
    { label: 'IndexedDB Storage Usage', value: formatBytes(diagnostics.storageUsageBytes) },
    { label: 'Unresolved Conflicts', value: String(diagnostics.conflictCount) },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Synchronization Diagnostics</h1>
          <p className="text-xs text-slate-400">
            Live measured telemetry from the StateSync Engine, IndexedDB queue, and Socket.IO transport.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void flushMutationQueue()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Flush Queue Now
          </button>

          <button
            onClick={toggleSimulateSyncFailure}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              diagnostics.simulateSyncFailure
                ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            {diagnostics.simulateSyncFailure
              ? 'DEV SIMULATION: Sync Failure Active (Click to Resume)'
              : 'DEV SIMULATION: Simulate Sync Failure'}
          </button>
        </div>
      </div>

      {/* Transport Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0c1222] p-4 text-xs">
        <div className="flex items-center gap-3">
          <Wifi className={`h-4 w-4 ${isOnline ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span>
            Network: <strong className="text-white">{isOnline ? 'Online' : 'Offline'}</strong>
          </span>
          <span className="text-slate-600">|</span>
          <span>
            WebSocket:{' '}
            <strong className={diagnostics.socketConnected ? 'text-emerald-300' : 'text-slate-400'}>
              {diagnostics.socketConnected ? 'Connected' : 'Disconnected'}
            </strong>
          </span>
          <span className="text-slate-600">|</span>
          <span>
            Engine State: <strong className="font-mono text-cyan-300">{syncStatus}</strong>
          </span>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          Device: {deviceId} • Session: {sessionId}
        </div>
      </div>

      {/* Measured Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-2xl border border-slate-800 bg-[#0c1222] p-4">
            <p className="text-[11px] font-medium text-slate-400">{m.label}</p>
            <p className="mt-2 font-mono text-xl font-bold text-white">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Sync Event Log */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-5">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Activity className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-white">Recent Synchronization Events</h2>
        </div>

        {diagnostics.recentEvents.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            <Database className="mx-auto mb-2 h-6 w-6 opacity-50" />
            No sync events recorded in this session yet. Edit a widget to observe live telemetry.
          </div>
        ) : (
          <div className="mt-3 divide-y divide-slate-800/70">
            {diagnostics.recentEvents.map((ev, idx) => (
              <div key={`${ev.timestamp}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-blue-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                    {ev.event}
                  </span>
                  <span className="text-slate-300">{ev.detail}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                  {ev.payloadBytes !== undefined && <span>{ev.payloadBytes} B</span>}
                  <span>{new Date(ev.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
