import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';

export function SyncStatusBadge() {
  const { syncStatus, pendingCount, conflicts, flushMutationQueue, serverRevision } = useAppStore();
  const unresolvedCount = conflicts.filter((c) => c.status === 'unresolved').length;

  if (syncStatus === 'conflict' || unresolvedCount > 0) {
    return (
      <Link
        to="/conflicts"
        className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
      >
        <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
        <span>Conflict detected ({unresolvedCount})</span>
      </Link>
    );
  }

  if (syncStatus === 'offline') {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300">
        <WifiOff className="h-3.5 w-3.5 text-amber-400" />
        <span>
          Working offline — changes saved locally
          {pendingCount > 0 ? ` (${pendingCount} queued)` : ''}
        </span>
      </div>
    );
  }

  if (syncStatus === 'syncing' || syncStatus === 'reconnecting') {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-300">
        <RefreshCw className="h-3.5 w-3.5 animate-spin text-cyan-400" />
        <span>
          {syncStatus === 'reconnecting'
            ? 'Reconnecting...'
            : `Synchronizing pending changes (${pendingCount})`}
        </span>
      </div>
    );
  }

  if (syncStatus === 'error') {
    return (
      <button
        onClick={() => void flushMutationQueue()}
        className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 text-xs font-medium text-orange-300 transition hover:bg-orange-500/20"
      >
        <CloudOff className="h-3.5 w-3.5 text-orange-400" />
        <span>Sync paused ({pendingCount} pending) — Retry</span>
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
      <span>All changes synced</span>
      <span className="font-mono text-[11px] text-emerald-400/80">rev {serverRevision}</span>
    </div>
  );
}
