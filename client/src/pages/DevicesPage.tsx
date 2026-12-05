import { useEffect, useState } from 'react';
import { Laptop, ShieldAlert, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { api } from '../services/api';
import { useAppStore } from '../stores/useAppStore';

export function DevicesPage() {
  const { addToast } = useAppStore();
  const [data, setData] = useState<Awaited<ReturnType<typeof api.devices.list>> | null>(null);

  const load = async () => {
    const res = await api.devices.list();
    setData(res);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRevoke = async (sessionId: string) => {
    await api.devices.revokeSession(sessionId);
    addToast({ type: 'info', title: 'Session revoked', description: 'Device signed out.' });
    await load();
  };

  if (!data) {
    return <div className="h-48 animate-pulse rounded-2xl bg-slate-900/60" />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Cross-Device Session Management</h1>
        <p className="text-xs text-slate-400">
          Monitor connected devices, inspect acknowledged revisions, and revoke remote sessions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.devices.map((dev) => {
          const isCurrent = dev.deviceId === data.currentDeviceId;
          const isMobile = dev.os === 'Android' || dev.os === 'iOS';
          const Icon = isMobile ? Smartphone : Laptop;
          const session = data.activeSessions.find((s) => s.deviceId === dev.deviceId);

          return (
            <div
              key={dev.deviceId}
              className={`rounded-2xl border p-5 ${
                isCurrent
                  ? 'border-cyan-500/50 bg-[#101a33]'
                  : 'border-slate-800 bg-[#0c1222]'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-blue-500/15 p-2 text-cyan-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {dev.deviceName}
                      {isCurrent && (
                        <span className="ml-2 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] text-cyan-300">
                          This Device
                        </span>
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {dev.browser} • {dev.os}
                    </p>
                  </div>
                </div>
                {dev.online ? (
                  <Wifi className="h-4 w-4 text-emerald-400" />
                ) : (
                  <WifiOff className="h-4 w-4 text-slate-500" />
                )}
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-400">
                <p>
                  Status:{' '}
                  <span className="font-semibold text-slate-200">{dev.syncStatus}</span>
                </p>
                <p>
                  Last Ack Revision:{' '}
                  <span className="font-mono text-cyan-300">rev {dev.lastAcknowledgedRevision}</span>
                </p>
                <p>
                  Last Active:{' '}
                  <span className="text-slate-300">
                    {new Date(dev.lastActiveAt).toLocaleString()}
                  </span>
                </p>
              </div>

              {session && !session.isCurrent && (
                <button
                  onClick={() => void handleRevoke(session.sessionId)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Revoke Session
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c1222] p-5">
        <h2 className="text-sm font-bold text-white">Recent Workspace Activity</h2>
        <div className="mt-3 divide-y divide-slate-800/80">
          {data.activity.map((item) => (
            <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
              <div>
                <span className="font-mono text-[11px] text-cyan-400">{item.eventType}</span>
                <span className="ml-2 text-slate-300">{item.summary}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
