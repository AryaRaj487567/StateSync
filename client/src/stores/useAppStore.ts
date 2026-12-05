import { create } from 'zustand';
import {
  FieldChange,
  MutationOpType,
  StateMutation,
  SyncConflict,
  UndoEntry,
  WidgetItem,
  WorkspaceState,
  applyMutationToState,
  createDefaultWorkspaceState,
  migrateWorkspaceState,
} from '@statesync/shared';
import { AuthUser, WorkspaceSummary, api, setAuthToken } from '../services/api';
import {
  SyncEventLog,
  detectDeviceMetadata,
  getOrCreateDeviceId,
  getOrCreateSessionId,
  localDb,
} from '../offline/db';
import { io, type Socket } from 'socket.io-client';

export type SyncStatusType =
  | 'synced'
  | 'offline'
  | 'reconnecting'
  | 'syncing'
  | 'conflict'
  | 'error';

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string;
}

export interface DiagnosticsSnapshot {
  localRevision: number;
  serverRevision: number;
  pendingCount: number;
  acknowledgedCount: number;
  lastSyncAt: number | null;
  lastLatencyMs: number | null;
  totalBytesTransferred: number;
  storageUsageBytes: number | null;
  conflictCount: number;
  connectedDevicesCount: number;
  socketConnected: boolean;
  simulateSyncFailure: boolean;
  recentEvents: SyncEventLog[];
}

interface AppStore {
  user: AuthUser | null;
  authChecked: boolean;
  deviceId: string;
  sessionId: string;

  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string | null;
  activeWorkspaceName: string;
  workspaceState: WorkspaceState;
  serverRevision: number;
  localRevision: number;

  syncStatus: SyncStatusType;
  isOnline: boolean;
  pendingCount: number;
  conflicts: SyncConflict[];
  toasts: ToastMessage[];

  undoStack: UndoEntry[];
  redoStack: UndoEntry[];

  diagnostics: DiagnosticsSnapshot;
  socket: Socket | null;

  // Actions
  initApp: () => Promise<void>;
  setOnline: (online: boolean) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;

  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => Promise<void>;

  loadWorkspaces: () => Promise<void>;
  openWorkspace: (workspaceId: string) => Promise<void>;
  createWorkspace: (name: string, description?: string, template?: 'default' | 'blank' | 'analytics') => Promise<string>;
  deleteWorkspace: (workspaceId: string) => Promise<void>;

  applyLocalMutation: (params: {
    opType: MutationOpType;
    targetPath: string;
    payload: unknown;
    fieldChanges?: FieldChange[];
    debounceMs?: number;
    recordUndo?: string;
  }) => void;

  undo: () => void;
  redo: () => void;

  flushMutationQueue: () => Promise<void>;
  refreshConflicts: () => Promise<void>;
  resolveConflict: (
    conflictId: string,
    resolution: 'resolved_local' | 'resolved_remote' | 'resolved_merged',
    mergedValue?: unknown
  ) => Promise<void>;

  toggleSimulateSyncFailure: () => void;
  updateTheme: (theme: 'dark' | 'light') => void;
}

const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
let queueProcessing = false;

export const useAppStore = create<AppStore>((set, get) => ({
  user: null,
  authChecked: false,
  deviceId: 'dev-init',
  sessionId: 'sess-init',

  workspaces: [],
  activeWorkspaceId: null,
  activeWorkspaceName: 'Operations Command Center',
  workspaceState: createDefaultWorkspaceState(),
  serverRevision: 1,
  localRevision: 1,

  syncStatus: navigator.onLine ? 'synced' : 'offline',
  isOnline: navigator.onLine,
  pendingCount: 0,
  conflicts: [],
  toasts: [],

  undoStack: [],
  redoStack: [],

  diagnostics: {
    localRevision: 1,
    serverRevision: 1,
    pendingCount: 0,
    acknowledgedCount: 0,
    lastSyncAt: null,
    lastLatencyMs: null,
    totalBytesTransferred: 0,
    storageUsageBytes: null,
    conflictCount: 0,
    connectedDevicesCount: 1,
    socketConnected: false,
    simulateSyncFailure: false,
    recentEvents: [],
  },
  socket: null,

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-4), { ...toast, id }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4500);
  },

  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setOnline: (online) => {
    set({
      isOnline: online,
      syncStatus: online ? 'reconnecting' : 'offline',
    });
    if (online) {
      get().addToast({
        type: 'info',
        title: 'Reconnecting',
        description: 'Connection restored. Synchronizing pending changes...',
      });
      void get().flushMutationQueue();
    } else {
      get().addToast({
        type: 'warning',
        title: 'Working offline — changes saved locally',
        description: 'All edits are queued safely in IndexedDB.',
      });
    }
  },

  initApp: async () => {
    const [deviceId, sessionId] = await Promise.all([
      getOrCreateDeviceId(),
      getOrCreateSessionId(),
    ]);
    set({ deviceId, sessionId });

    // Restore cached workspace from IndexedDB immediately for instant/offline startup
    const lastWsId = localStorage.getItem('statesync_active_workspace');
    if (lastWsId) {
      const cached = await localDb.workspaces.get(lastWsId);
      const pending = await localDb.mutations.where('workspaceId').equals(lastWsId).count();
      const recentLogs = await localDb.syncLogs
        .where('workspaceId')
        .equals(lastWsId)
        .reverse()
        .limit(25)
        .toArray();

      if (cached) {
        const migrated = migrateWorkspaceState(cached.state);
        document.documentElement.className = migrated.preferences.theme;
        set({
          activeWorkspaceId: cached.id,
          activeWorkspaceName: cached.name,
          workspaceState: migrated,
          localRevision: cached.revision,
          pendingCount: pending,
          diagnostics: {
            ...get().diagnostics,
            localRevision: cached.revision,
            pendingCount: pending,
            recentEvents: recentLogs,
          },
        });
      }
    }

    if (navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        set((s) => ({
          diagnostics: { ...s.diagnostics, storageUsageBytes: est.usage ?? null },
        }));
      } catch {
        // ignore
      }
    }

    // Verify auth session if online
    try {
      const meRes = await api.auth.me();
      set({ user: meRes.user, authChecked: true });
      await get().loadWorkspaces();
      const targetWsId = lastWsId || get().workspaces[0]?.id;
      if (targetWsId) {
        await get().openWorkspace(targetWsId);
      }
    } catch {
      // If offline and we have a cached user profile, keep local session usable
      const cachedUser = localStorage.getItem('statesync_user');
      if (!navigator.onLine && cachedUser) {
        try {
          set({ user: JSON.parse(cachedUser) as AuthUser, authChecked: true, syncStatus: 'offline' });
          return;
        } catch {
          // ignore
        }
      }
      set({ user: null, authChecked: true });
    }
  },

  login: async (email, password) => {
    const meta = detectDeviceMetadata();
    const res = await api.auth.login({
      email,
      password,
      deviceId: get().deviceId,
      ...meta,
    });
    setAuthToken(res.token);
    localStorage.setItem('statesync_user', JSON.stringify(res.user));
    set({ user: res.user, sessionId: res.sessionId, deviceId: res.deviceId });
    await get().loadWorkspaces();
    const firstWs = get().workspaces[0];
    if (firstWs) {
      await get().openWorkspace(firstWs.id);
    }
  },

  register: async (name, email, password) => {
    const meta = detectDeviceMetadata();
    const res = await api.auth.register({
      name,
      email,
      password,
      deviceId: get().deviceId,
      ...meta,
    });
    setAuthToken(res.token);
    localStorage.setItem('statesync_user', JSON.stringify(res.user));
    set({ user: res.user, sessionId: res.sessionId, deviceId: res.deviceId });
    await get().loadWorkspaces();
    if (res.defaultWorkspaceId) {
      await get().openWorkspace(res.defaultWorkspaceId);
    }
  },

  demoLogin: async () => {
    const meta = detectDeviceMetadata();
    const res = await api.auth.demo({
      deviceId: get().deviceId,
      ...meta,
    });
    setAuthToken(res.token);
    localStorage.setItem('statesync_user', JSON.stringify(res.user));
    set({ user: res.user, sessionId: res.sessionId, deviceId: res.deviceId });
    await get().loadWorkspaces();
    const wsId = res.defaultWorkspaceId || get().workspaces[0]?.id;
    if (wsId) {
      await get().openWorkspace(wsId);
    }
  },

  logout: async () => {
    try {
      await api.auth.logout();
    } catch {
      // ignore if offline
    }
    get().socket?.disconnect();
    setAuthToken(null);
    localStorage.removeItem('statesync_user');
    localStorage.removeItem('statesync_active_workspace');
    set({ user: null, workspaces: [], activeWorkspaceId: null, socket: null });
  },

  loadWorkspaces: async () => {
    const res = await api.workspaces.list();
    set({ workspaces: res.workspaces });
  },

  openWorkspace: async (workspaceId) => {
    localStorage.setItem('statesync_active_workspace', workspaceId);
    set({ activeWorkspaceId: workspaceId });

    // Load local IndexedDB first so pending offline edits are never clobbered
    const localCached = await localDb.workspaces.get(workspaceId);
    const pendingMutations = await localDb.mutations
      .where('workspaceId')
      .equals(workspaceId)
      .sortBy('createdAt');

    if (localCached) {
      set({
        activeWorkspaceName: localCached.name,
        workspaceState: migrateWorkspaceState(localCached.state),
        localRevision: localCached.revision,
        pendingCount: pendingMutations.length,
      });
    }

    if (navigator.onLine) {
      try {
        const res = await api.workspaces.get(workspaceId);
        const ws = res.workspace;

        // If no pending local mutations, adopt authoritative server state
        let effectiveState = migrateWorkspaceState(ws.state);
        if (pendingMutations.length > 0) {
          for (const pm of pendingMutations) {
            effectiveState = applyMutationToState(effectiveState, pm.mutation);
          }
        }

        document.documentElement.className = effectiveState.preferences.theme;

        await localDb.workspaces.put({
          id: ws.id,
          name: ws.name,
          description: ws.description,
          revision: ws.revision,
          state: effectiveState,
          lastSyncedAt: Date.now(),
          updatedAt: Date.now(),
        });

        set((s) => ({
          activeWorkspaceName: ws.name,
          workspaceState: effectiveState,
          serverRevision: ws.revision,
          localRevision: ws.revision,
          syncStatus: pendingMutations.length > 0 ? 'syncing' : ws.unresolvedConflicts > 0 ? 'conflict' : 'synced',
          diagnostics: {
            ...s.diagnostics,
            serverRevision: ws.revision,
            localRevision: ws.revision,
            pendingCount: pendingMutations.length,
            conflictCount: ws.unresolvedConflicts,
            lastSyncAt: Date.now(),
          },
        }));

        await get().refreshConflicts();
        connectSocketForWorkspace(workspaceId);
        if (pendingMutations.length > 0) {
          void get().flushMutationQueue();
        }
      } catch {
        set({ syncStatus: navigator.onLine ? 'error' : 'offline' });
      }
    }
  },

  createWorkspace: async (name, description, template = 'default') => {
    const res = await api.workspaces.create({ name, description, template });
    await get().loadWorkspaces();
    await get().openWorkspace(res.workspace.id);
    return res.workspace.id;
  },

  deleteWorkspace: async (workspaceId) => {
    await api.workspaces.delete(workspaceId);
    await localDb.workspaces.delete(workspaceId);
    await get().loadWorkspaces();
    const nextWs = get().workspaces[0];
    if (nextWs) {
      await get().openWorkspace(nextWs.id);
    }
  },

  applyLocalMutation: ({
    opType,
    targetPath,
    payload,
    fieldChanges = [],
    debounceMs = 0,
    recordUndo,
  }) => {
    const state = get();
    const workspaceId = state.activeWorkspaceId;
    if (!workspaceId) return;

    if (recordUndo) {
      const entry: UndoEntry = {
        id: `undo-${Date.now()}`,
        label: recordUndo,
        timestamp: Date.now(),
        dashboards: JSON.parse(JSON.stringify(state.workspaceState.dashboards)),
        activeDashboardId: state.workspaceState.activeDashboardId,
        selectedWidgetId: state.workspaceState.selectedWidgetId,
      };
      set((s) => ({
        undoStack: [...s.undoStack.slice(-19), entry],
        redoStack: [],
      }));
    }

    const mutation: StateMutation = {
      mutationId: `mut-${crypto.randomUUID()}`,
      workspaceId,
      deviceId: state.deviceId,
      sessionId: state.sessionId,
      baseRevision: state.serverRevision,
      opType,
      targetPath,
      payload,
      fieldChanges,
      timestamp: Date.now(),
      schemaVersion: state.workspaceState.schemaVersion,
    };

    const nextWorkspaceState = applyMutationToState(state.workspaceState, mutation);

    // 1. Update Zustand state immediately
    set({
      workspaceState: nextWorkspaceState,
      localRevision: state.localRevision + 1,
      syncStatus: state.isOnline ? 'syncing' : 'offline',
    });

    // 2. Persist immediately to IndexedDB
    void localDb.workspaces.put({
      id: workspaceId,
      name: state.activeWorkspaceName,
      description: '',
      revision: state.localRevision + 1,
      state: nextWorkspaceState,
      lastSyncedAt: state.diagnostics.lastSyncAt || Date.now(),
      updatedAt: Date.now(),
    });

    const enqueueAndFlush = async () => {
      await localDb.mutations.put({
        mutationId: mutation.mutationId,
        workspaceId,
        mutation,
        status: 'pending',
        retries: 0,
        nextRetryAt: 0,
        createdAt: Date.now(),
      });
      const count = await localDb.mutations.where('workspaceId').equals(workspaceId).count();
      set((s) => ({
        pendingCount: count,
        diagnostics: { ...s.diagnostics, pendingCount: count, localRevision: get().localRevision },
      }));
      void get().flushMutationQueue();
    };

    if (debounceMs > 0) {
      const key = `${workspaceId}:${opType}:${targetPath}`;
      const existingTimer = debounceTimers.get(key);
      if (existingTimer) clearTimeout(existingTimer);
      debounceTimers.set(
        key,
        setTimeout(() => {
          debounceTimers.delete(key);
          void enqueueAndFlush();
        }, debounceMs)
      );
    } else {
      void enqueueAndFlush();
    }
  },

  undo: () => {
    const { undoStack, workspaceState } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    const redoEntry: UndoEntry = {
      id: `redo-${Date.now()}`,
      label: prev.label,
      timestamp: Date.now(),
      dashboards: JSON.parse(JSON.stringify(workspaceState.dashboards)),
      activeDashboardId: workspaceState.activeDashboardId,
      selectedWidgetId: workspaceState.selectedWidgetId,
    };
    set((s) => ({
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack.slice(-19), redoEntry],
    }));

    const restored: WorkspaceState = {
      ...workspaceState,
      dashboards: prev.dashboards,
      activeDashboardId: prev.activeDashboardId,
      selectedWidgetId: prev.selectedWidgetId,
    };
    get().applyLocalMutation({
      opType: 'FULL_REPLACE',
      targetPath: 'workspace',
      payload: restored,
    });
  },

  redo: () => {
    const { redoStack, workspaceState } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    const undoEntry: UndoEntry = {
      id: `undo-${Date.now()}`,
      label: next.label,
      timestamp: Date.now(),
      dashboards: JSON.parse(JSON.stringify(workspaceState.dashboards)),
      activeDashboardId: workspaceState.activeDashboardId,
      selectedWidgetId: workspaceState.selectedWidgetId,
    };
    set((s) => ({
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack.slice(-19), undoEntry],
    }));

    const restored: WorkspaceState = {
      ...workspaceState,
      dashboards: next.dashboards,
      activeDashboardId: next.activeDashboardId,
      selectedWidgetId: next.selectedWidgetId,
    };
    get().applyLocalMutation({
      opType: 'FULL_REPLACE',
      targetPath: 'workspace',
      payload: restored,
    });
  },

  flushMutationQueue: async () => {
    if (queueProcessing) return;
    const state = get();
    const workspaceId = state.activeWorkspaceId;
    if (!workspaceId || !navigator.onLine || state.diagnostics.simulateSyncFailure) {
      if (!navigator.onLine) set({ syncStatus: 'offline' });
      return;
    }

    queueProcessing = true;
    try {
      const pending = await localDb.mutations
        .where('workspaceId')
        .equals(workspaceId)
        .sortBy('createdAt');

      if (pending.length === 0) {
        set({ syncStatus: get().conflicts.some((c) => c.status === 'unresolved') ? 'conflict' : 'synced', pendingCount: 0 });
        return;
      }

      set({ syncStatus: 'syncing' });

      for (const item of pending) {
        if (!navigator.onLine || get().diagnostics.simulateSyncFailure) {
          break;
        }
        if (item.nextRetryAt > Date.now()) {
          continue;
        }

        const startTs = performance.now();
        try {
          // Ensure baseRevision tracks latest known serverRevision for sequential queued mutations
          const mutToSend: StateMutation = {
            ...item.mutation,
            baseRevision: Math.min(item.mutation.baseRevision, get().serverRevision),
          };
          const payloadBytes = new Blob([JSON.stringify(mutToSend)]).size;

          const res = await api.workspaces.submitMutation(workspaceId, mutToSend);
          const latencyMs = Math.round(performance.now() - startTs);

          await localDb.mutations.delete(item.mutationId);

          const logEntry: SyncEventLog = {
            workspaceId,
            event: res.conflicts.length > 0 ? 'CONFLICT_DETECTED' : res.autoMerged ? 'AUTO_MERGED' : 'MUTATION_ACK',
            detail: `${mutToSend.opType} -> rev ${res.revision} (${latencyMs}ms)`,
            timestamp: Date.now(),
            latencyMs,
            payloadBytes,
          };
          await localDb.syncLogs.add(logEntry);

          const remaining = await localDb.mutations.where('workspaceId').equals(workspaceId).count();

          set((s) => ({
            serverRevision: res.revision,
            localRevision: res.revision,
            pendingCount: remaining,
            syncStatus:
              res.conflicts.length > 0
                ? 'conflict'
                : remaining > 0
                  ? 'syncing'
                  : 'synced',
            diagnostics: {
              ...s.diagnostics,
              serverRevision: res.revision,
              localRevision: res.revision,
              pendingCount: remaining,
              acknowledgedCount: s.diagnostics.acknowledgedCount + 1,
              lastSyncAt: Date.now(),
              lastLatencyMs: latencyMs,
              totalBytesTransferred: s.diagnostics.totalBytesTransferred + payloadBytes,
              recentEvents: [logEntry, ...s.diagnostics.recentEvents].slice(0, 25),
            },
          }));

          if (res.conflicts.length > 0) {
            await get().refreshConflicts();
            get().addToast({
              type: 'warning',
              title: 'Conflict detected',
              description: 'Conflicting edits preserved in Conflict Resolution Center.',
            });
          }
        } catch (err) {
          const retries = item.retries + 1;
          const backoffMs = Math.min(30000, 1000 * Math.pow(2, retries));
          await localDb.mutations.update(item.mutationId, {
            status: 'failed',
            retries,
            nextRetryAt: Date.now() + backoffMs,
            lastError: err instanceof Error ? err.message : 'Sync failed',
          });
          set({ syncStatus: 'error' });
          break;
        }
      }
    } finally {
      queueProcessing = false;
    }
  },

  refreshConflicts: async () => {
    const workspaceId = get().activeWorkspaceId;
    if (!workspaceId || !navigator.onLine) return;
    try {
      const res = await api.workspaces.conflicts(workspaceId);
      const unresolvedCount = res.conflicts.filter((c) => c.status === 'unresolved').length;
      set((s) => ({
        conflicts: res.conflicts,
        diagnostics: { ...s.diagnostics, conflictCount: unresolvedCount },
      }));
    } catch {
      // ignore
    }
  },

  resolveConflict: async (conflictId, resolution, mergedValue) => {
    const workspaceId = get().activeWorkspaceId;
    if (!workspaceId) return;
    const res = await api.workspaces.resolveConflict(workspaceId, conflictId, resolution, mergedValue);
    set((s) => ({
      workspaceState: migrateWorkspaceState(res.state),
      serverRevision: res.revision,
      localRevision: res.revision,
      diagnostics: {
        ...s.diagnostics,
        serverRevision: res.revision,
        localRevision: res.revision,
      },
    }));
    await get().refreshConflicts();
    get().addToast({
      type: 'success',
      title: 'Conflict resolved',
      description: `Workspace updated to revision ${res.revision}.`,
    });
  },

  toggleSimulateSyncFailure: () => {
    set((s) => {
      const next = !s.diagnostics.simulateSyncFailure;
      return {
        diagnostics: { ...s.diagnostics, simulateSyncFailure: next },
        syncStatus: next ? 'error' : navigator.onLine ? 'synced' : 'offline',
      };
    });
    if (!get().diagnostics.simulateSyncFailure) {
      void get().flushMutationQueue();
    }
  },

  updateTheme: (theme) => {
    document.documentElement.className = theme;
    get().applyLocalMutation({
      opType: 'UPDATE_PREFERENCES',
      targetPath: 'preferences',
      payload: { theme },
      fieldChanges: [{ path: 'preferences.theme', newValue: theme }],
    });
  },
}));

function connectSocketForWorkspace(workspaceId: string) {
  const store = useAppStore.getState();
  const wsUrl = import.meta.env.VITE_WS_URL || window.location.origin;
  const token = localStorage.getItem('statesync_bearer_token');

  if (store.socket) {
    store.socket.emit('workspace:subscribe', workspaceId);
    return;
  }

  const socket = io(wsUrl, {
    withCredentials: true,
    auth: token ? { token } : undefined,
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    useAppStore.setState((s) => ({
      diagnostics: { ...s.diagnostics, socketConnected: true },
    }));
    const activeId = useAppStore.getState().activeWorkspaceId;
    if (activeId) {
      socket.emit('workspace:subscribe', activeId);
    }
  });

  socket.on('disconnect', () => {
    useAppStore.setState((s) => ({
      diagnostics: { ...s.diagnostics, socketConnected: false },
    }));
  });

  socket.on(
    'state:updated',
    (data: {
      workspaceId: string;
      revision: number;
      state: WorkspaceState;
      sourceDeviceId: string;
    }) => {
      const current = useAppStore.getState();
      if (data.workspaceId !== current.activeWorkspaceId) return;
      if (data.sourceDeviceId === current.deviceId && data.revision <= current.serverRevision) return;

      const migrated = migrateWorkspaceState(data.state);
      void localDb.workspaces.put({
        id: data.workspaceId,
        name: current.activeWorkspaceName,
        description: '',
        revision: data.revision,
        state: migrated,
        lastSyncedAt: Date.now(),
        updatedAt: Date.now(),
      });

      useAppStore.setState((s) => ({
        workspaceState: migrated,
        serverRevision: data.revision,
        localRevision: data.revision,
        syncStatus: 'synced',
        diagnostics: {
          ...s.diagnostics,
          serverRevision: data.revision,
          localRevision: data.revision,
          lastSyncAt: Date.now(),
        },
      }));
    }
  );

  socket.on('conflict:detected', () => {
    void useAppStore.getState().refreshConflicts();
    useAppStore.setState({ syncStatus: 'conflict' });
  });

  useAppStore.setState({ socket });
}
