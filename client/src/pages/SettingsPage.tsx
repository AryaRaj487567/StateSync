import { Moon, Sun, Trash2 } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { localDb } from '../offline/db';

export function SettingsPage() {
  const { workspaceState, updateTheme, applyLocalMutation, deviceId, addToast } = useAppStore();
  const prefs = workspaceState.preferences;

  const handleClearCache = async () => {
    await localDb.syncLogs.clear();
    addToast({
      type: 'info',
      title: 'Local sync logs cleared',
      description: 'Pending offline mutations and workspace snapshots remain preserved.',
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings &amp; Preferences</h1>
        <p className="text-xs text-slate-400">
          Preferences are synchronized across your devices via the StateSync Engine.
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0c1222] p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Interface Theme</h3>
            <p className="text-xs text-slate-400">Dark-first navy/cyan or light mode</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => updateTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                prefs.theme === 'dark'
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
            <button
              onClick={() => updateTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                prefs.theme === 'light'
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Automatic Real-Time Sync</h3>
            <p className="text-xs text-slate-400">Sync mutations automatically when online</p>
          </div>
          <button
            onClick={() =>
              applyLocalMutation({
                opType: 'UPDATE_PREFERENCES',
                targetPath: 'preferences',
                payload: { autoSync: !prefs.autoSync },
                fieldChanges: [{ path: 'preferences.autoSync', newValue: !prefs.autoSync }],
              })
            }
            className={`rounded-full px-4 py-1.5 text-xs font-bold ${
              prefs.autoSync
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {prefs.autoSync ? 'Enabled' : 'Paused'}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Local Device Identifier</h3>
            <p className="font-mono text-xs text-cyan-300">{deviceId}</p>
          </div>
          <button
            onClick={() => void handleClearCache()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Sync Logs
          </button>
        </div>
      </div>
    </div>
  );
}
