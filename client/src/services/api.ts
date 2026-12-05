import { StateMutation, SyncConflict, WorkspaceState } from '@statesync/shared';

const API_BASE = import.meta.env.VITE_API_URL || '';

function getAuthToken(): string | null {
  return localStorage.getItem('statesync_bearer_token');
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem('statesync_bearer_token', token);
  } else {
    localStorage.removeItem('statesync_bearer_token');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      message = errBody.error || message;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface AuthResponse {
  user: AuthUser;
  sessionId: string;
  deviceId: string;
  token: string;
  defaultWorkspaceId?: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  description: string;
  revision: number;
  schemaVersion: number;
  lastSyncedAt: string;
  lastDeviceId?: string;
  workflowStage?: string;
  currentRoute?: string;
  selectedWidgetId?: string | null;
  updatedAt: string;
}

export interface WorkspaceDetail {
  id: string;
  name: string;
  description: string;
  revision: number;
  schemaVersion: number;
  state: WorkspaceState;
  lastSyncedAt: string;
  lastDeviceId?: string;
  unresolvedConflicts: number;
}

export const api = {
  auth: {
    register: (data: {
      name: string;
      email: string;
      password: string;
      deviceId?: string;
      deviceName?: string;
      browser?: string;
      os?: string;
    }) => request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data: {
      email: string;
      password: string;
      deviceId?: string;
      deviceName?: string;
      browser?: string;
      os?: string;
    }) => request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    demo: (data?: { deviceId?: string; deviceName?: string; browser?: string; os?: string }) =>
      request<AuthResponse>('/api/auth/demo', { method: 'POST', body: JSON.stringify(data || {}) }),
    logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
    me: () => request<{ user: AuthUser; sessionId: string; deviceId: string }>('/api/auth/me'),
  },
  workspaces: {
    list: () => request<{ workspaces: WorkspaceSummary[] }>('/api/workspaces'),
    create: (data: { name: string; description?: string; template?: 'default' | 'blank' | 'analytics' }) =>
      request<{ workspace: WorkspaceDetail }>('/api/workspaces', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => request<{ workspace: WorkspaceDetail }>(`/api/workspaces/${id}`),
    updateMeta: (id: string, data: { name?: string; description?: string }) =>
      request<{ workspace: WorkspaceSummary }>(`/api/workspaces/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) => request<{ ok: boolean }>(`/api/workspaces/${id}`, { method: 'DELETE' }),
    submitMutation: (id: string, mutation: StateMutation) =>
      request<{
        duplicate: boolean;
        mutationId: string;
        revision: number;
        status: 'acknowledged' | 'merged' | 'conflict';
        autoMerged: boolean;
        conflicts: Array<{
          conflictId: string;
          fieldPath: string;
          localValue: unknown;
          remoteValue: unknown;
          serverRevision: number;
        }>;
        state: WorkspaceState;
      }>(`/api/workspaces/${id}/mutations`, {
        method: 'POST',
        body: JSON.stringify(mutation),
      }),
    history: (id: string) =>
      request<{
        currentRevision: number;
        snapshots: Array<{
          id: string;
          revision: number;
          label: string;
          deviceId: string;
          createdAt: string;
          state: WorkspaceState;
        }>;
        mutations: Array<{
          mutationId: string;
          deviceId: string;
          baseRevision: number;
          resultingRevision: number;
          opType: string;
          targetPath: string;
          status: string;
          createdAt: string;
        }>;
      }>(`/api/workspaces/${id}/history`),
    createSnapshot: (id: string, label?: string) =>
      request<{ snapshot: { id: string; revision: number; label: string; createdAt: string } }>(
        `/api/workspaces/${id}/snapshots`,
        { method: 'POST', body: JSON.stringify({ label }) }
      ),
    restore: (id: string, snapshotId: string) =>
      request<{ revision: number; state: WorkspaceState; restoredFromRevision: number }>(
        `/api/workspaces/${id}/restore/${snapshotId}`,
        { method: 'POST' }
      ),
    conflicts: (id: string) => request<{ conflicts: SyncConflict[] }>(`/api/workspaces/${id}/conflicts`),
    resolveConflict: (
      id: string,
      conflictId: string,
      resolution: 'resolved_local' | 'resolved_remote' | 'resolved_merged',
      mergedValue?: unknown
    ) =>
      request<{ conflict: SyncConflict; revision: number; state: WorkspaceState }>(
        `/api/workspaces/${id}/conflicts/${conflictId}/resolve`,
        { method: 'POST', body: JSON.stringify({ resolution, mergedValue }) }
      ),
  },
  devices: {
    list: () =>
      request<{
        currentDeviceId: string;
        currentSessionId: string;
        devices: Array<{
          deviceId: string;
          deviceName: string;
          browser: string;
          os: string;
          online: boolean;
          lastActiveAt: string;
          lastAcknowledgedRevision: number;
          currentWorkspaceId?: string;
          syncStatus: string;
        }>;
        activeSessions: Array<{
          sessionId: string;
          deviceId: string;
          lastSeenAt: string;
          createdAt: string;
          isCurrent: boolean;
        }>;
        activity: Array<{
          _id: string;
          eventType: string;
          summary: string;
          deviceId?: string;
          createdAt: string;
        }>;
      }>('/api/devices'),
    register: (data: Record<string, unknown>) =>
      request<{ device: unknown }>('/api/devices/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    revokeSession: (sessionId: string) =>
      request<{ ok: boolean }>(`/api/devices/sessions/${sessionId}`, { method: 'DELETE' }),
  },
};
