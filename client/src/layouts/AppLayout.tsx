import { ReactNode, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  GitBranch,
  History,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PenTool,
  Plus,
  Redo2,
  RotateCcw,
  Settings,
  Sun,
  Undo2,
  Workflow,
  X,
} from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { SyncStatusBadge } from '../components/SyncStatusBadge';

export function AppLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const {
    user,
    workspaces,
    activeWorkspaceId,
    workspaceState,
    openWorkspace,
    createWorkspace,
    logout,
    undo,
    redo,
    undoStack,
    redoStack,
    conflicts,
    updateTheme,
    applyLocalMutation,
  } = useAppStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newWsModalOpen, setNewWsModalOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');

  const sidebarOpen = workspaceState.viewport.sidebarOpen;
  const unresolvedCount = conflicts.filter((c) => c.status === 'unresolved').length;
  const theme = workspaceState.preferences.theme;

  const navItems = [
    { to: '/dashboard', label: 'Workspace', icon: LayoutDashboard },
    { to: '/editor', label: 'Dashboard Builder', icon: PenTool },
    { to: '/workflow', label: 'Workflow Wizard', icon: Workflow },
    { to: '/resume', label: 'Resume Flow', icon: RotateCcw },
    { to: '/devices', label: 'Devices', icon: Laptop },
    { to: '/history', label: 'State Timeline', icon: History },
    {
      to: '/conflicts',
      label: 'Conflict Center',
      icon: AlertTriangle,
      badge: unresolvedCount > 0 ? unresolvedCount : undefined,
    },
    { to: '/diagnostics', label: 'Sync Diagnostics', icon: Activity },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleToggleSidebar = () => {
    applyLocalMutation({
      opType: 'UPDATE_VIEWPORT',
      targetPath: 'viewport',
      payload: { sidebarOpen: !sidebarOpen },
      fieldChanges: [{ path: 'viewport.sidebarOpen', newValue: !sidebarOpen }],
    });
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    await createWorkspace(newWsName.trim(), 'Custom StateSync workspace', 'default');
    setNewWsName('');
    setNewWsModalOpen(false);
    navigate('/editor');
  };

  return (
    <div
      className={`flex min-h-screen ${
        theme === 'light' ? 'bg-slate-50 text-slate-900' : 'bg-[#060913] text-slate-100'
      }`}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden border-r border-slate-800/80 bg-[#0c1222]/90 transition-all duration-200 lg:flex lg:flex-col ${
          sidebarOpen ? 'w-64' : 'w-16'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          {sidebarOpen && (
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 font-bold text-slate-950">
                S
              </div>
              <div>
                <span className="text-sm font-bold tracking-tight text-white">StateSync</span>
                <span className="block text-[10px] font-medium text-cyan-400">SNH-WD-01</span>
              </div>
            </Link>
          )}
          <button
            onClick={handleToggleSidebar}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        {sidebarOpen && (
          <div className="border-b border-slate-800/80 p-3">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Active Workspace
            </label>
            <div className="flex gap-1.5">
              <select
                value={activeWorkspaceId || ''}
                onChange={(e) => void openWorkspace(e.target.value)}
                className="w-full rounded-lg border border-slate-700/70 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name} (rev {ws.revision})
                  </option>
                ))}
              </select>
              <button
                onClick={() => setNewWsModalOpen(true)}
                className="rounded-lg border border-slate-700/70 bg-slate-900 p-1.5 text-slate-300 hover:border-blue-500 hover:text-white"
                title="Create Workspace"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <nav className="flex-1 space-y-1 p-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-blue-600/20 text-cyan-300 ring-1 ring-blue-500/30'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`
                }
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {sidebarOpen && <span>{item.label}</span>}
                </div>
                {sidebarOpen && item.badge !== undefined && (
                  <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-3">
          {sidebarOpen ? (
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
                <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
              </div>
              <button
                onClick={() => void logout().then(() => navigate('/login'))}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => void logout().then(() => navigate('/login'))}
              className="mx-auto flex rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col bg-[#0c1222] p-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-base font-bold text-white">StateSync</span>
              <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-blue-600/20 text-cyan-300' : 'text-slate-300'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </div>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#060913]/85 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <SyncStatusBadge />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={undo}
              disabled={undoStack.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-slate-700 disabled:opacity-40"
              title="Undo"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-slate-700 disabled:opacity-40"
              title="Redo"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Redo</span>
            </button>
            <button
              onClick={() => updateTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-lg border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 transition hover:border-slate-700"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Create Workspace Modal */}
      {newWsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0c1222] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Create New Workspace</h3>
              <button onClick={() => setNewWsModalOpen(false)} className="text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreateWorkspace(e)} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Workspace Name
                </label>
                <input
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="e.g. Q1 Product Analytics"
                  required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewWsModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white"
                >
                  Create Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
