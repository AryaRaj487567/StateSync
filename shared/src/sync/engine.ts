import {
  CURRENT_SCHEMA_VERSION,
  DashboardItem,
  FieldChange,
  StateMutation,
  SyncConflict,
  WidgetItem,
  WorkspaceState,
} from '../types/state.js';
import { createDefaultWorkspaceState } from './defaults.js';

const FORBIDDEN_SECRET_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'jwt',
  'secret',
  'apikey',
  'creditcard',
  'cvv',
  'ssn',
]);

export function sanitizeStateForSync<T>(input: T): T {
  if (input === null || input === undefined || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeStateForSync(item)) as unknown as T;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (FORBIDDEN_SECRET_KEYS.has(key.toLowerCase())) {
      continue;
    }
    result[key] = sanitizeStateForSync(value);
  }
  return result as T;
}

export function cloneState<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function migrateWorkspaceState(raw: unknown): WorkspaceState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultWorkspaceState();
  }
  const candidate = raw as Partial<WorkspaceState>;
  const base = createDefaultWorkspaceState();
  return {
    ...base,
    ...candidate,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    navigation: { ...base.navigation, ...(candidate.navigation ?? {}) },
    drafts: { ...base.drafts, ...(candidate.drafts ?? {}) },
    viewport: { ...base.viewport, ...(candidate.viewport ?? {}) },
    workflow: { ...base.workflow, ...(candidate.workflow ?? {}) },
    calculations: { ...base.calculations, ...(candidate.calculations ?? {}) },
    preferences: { ...base.preferences, ...(candidate.preferences ?? {}) },
    filters: { ...base.filters, ...(candidate.filters ?? {}) },
    roleContext: { ...base.roleContext, ...(candidate.roleContext ?? {}) },
    dashboards: Array.isArray(candidate.dashboards) && candidate.dashboards.length > 0
      ? candidate.dashboards
      : base.dashboards,
  };
}

function setByDotPath(obj: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split('.').filter(Boolean);
  if (parts.length === 0) return;
  let curr: Record<string, unknown> = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
    if (!curr[key] || typeof curr[key] !== 'object') {
      curr[key] = {};
    }
    curr = curr[key] as Record<string, unknown>;
  }
  const lastKey = parts[parts.length - 1];
  if (lastKey === '__proto__' || lastKey === 'constructor' || lastKey === 'prototype') return;
  curr[lastKey] = value;
}

export function applyFieldChangeToState(state: WorkspaceState, change: FieldChange): WorkspaceState {
  const next = cloneState(state);
  const path = change.path;

  if (path.startsWith('widget:')) {
    // Format: widget:<dashboardId>:<widgetId>.<field> OR widget:<widgetId>.<field>
    const rest = path.slice('widget:'.length);
    const dotIdx = rest.indexOf('.');
    if (dotIdx !== -1) {
      const idPart = rest.slice(0, dotIdx);
      const field = rest.slice(dotIdx + 1);
      const [maybeDashId, maybeWidgetId] = idPart.includes(':') ? idPart.split(':') : [null, idPart];
      const targetDash =
        (maybeDashId ? next.dashboards.find((d) => d.id === maybeDashId) : null) ??
        next.dashboards.find((d) => d.id === next.activeDashboardId) ??
        next.dashboards[0];
      if (targetDash) {
        const widget = targetDash.widgets.find((w) => w.id === maybeWidgetId);
        if (widget && field && field !== '__proto__' && field !== 'constructor') {
          (widget as unknown as Record<string, unknown>)[field] = change.newValue;
          widget.updatedAt = Date.now();
        }
      }
      return next;
    }
  }

  setByDotPath(next as unknown as Record<string, unknown>, path, change.newValue);
  return next;
}

export function applyMutationToState(state: WorkspaceState, mutation: StateMutation): WorkspaceState {
  const next = cloneState(state);
  const payload = sanitizeStateForSync(mutation.payload) as Record<string, unknown> | undefined;

  switch (mutation.opType) {
    case 'FULL_REPLACE': {
      if (payload && typeof payload === 'object') {
        return migrateWorkspaceState(payload);
      }
      return next;
    }
    case 'SET_PATH': {
      setByDotPath(next as unknown as Record<string, unknown>, mutation.targetPath, mutation.payload);
      break;
    }
    case 'UPDATE_WIDGET': {
      const dashId = (payload?.dashboardId as string) || next.activeDashboardId;
      const widgetId = payload?.widgetId as string;
      const patch = (payload?.patch as Partial<WidgetItem>) || {};
      const dash = next.dashboards.find((d) => d.id === dashId);
      if (dash && widgetId) {
        const idx = dash.widgets.findIndex((w) => w.id === widgetId);
        if (idx !== -1) {
          dash.widgets[idx] = {
            ...dash.widgets[idx],
            ...patch,
            updatedAt: mutation.timestamp,
          };
          dash.updatedAt = mutation.timestamp;
        }
      }
      break;
    }
    case 'ADD_WIDGET': {
      const dashId = (payload?.dashboardId as string) || next.activeDashboardId;
      const widget = payload?.widget as WidgetItem | undefined;
      const dash = next.dashboards.find((d) => d.id === dashId);
      if (dash && widget) {
        const exists = dash.widgets.some((w) => w.id === widget.id);
        if (!exists) {
          dash.widgets.push(widget);
          dash.updatedAt = mutation.timestamp;
          next.selectedWidgetId = widget.id;
        }
      }
      break;
    }
    case 'REMOVE_WIDGET': {
      const dashId = (payload?.dashboardId as string) || next.activeDashboardId;
      const widgetId = payload?.widgetId as string;
      const dash = next.dashboards.find((d) => d.id === dashId);
      if (dash && widgetId) {
        dash.widgets = dash.widgets.filter((w) => w.id !== widgetId);
        dash.updatedAt = mutation.timestamp;
        if (next.selectedWidgetId === widgetId) {
          next.selectedWidgetId = dash.widgets[0]?.id ?? null;
        }
      }
      break;
    }
    case 'REORDER_WIDGETS': {
      const dashId = (payload?.dashboardId as string) || next.activeDashboardId;
      const orderedIds = (payload?.orderedIds as string[]) || [];
      const dash = next.dashboards.find((d) => d.id === dashId);
      if (dash && orderedIds.length > 0) {
        const map = new Map(dash.widgets.map((w) => [w.id, w]));
        const reordered: WidgetItem[] = [];
        orderedIds.forEach((id, index) => {
          const item = map.get(id);
          if (item) {
            reordered.push({ ...item, order: index });
            map.delete(id);
          }
        });
        for (const leftover of map.values()) {
          reordered.push({ ...leftover, order: reordered.length });
        }
        dash.widgets = reordered;
        dash.updatedAt = mutation.timestamp;
      }
      break;
    }
    case 'ADD_DASHBOARD': {
      const dashboard = payload?.dashboard as DashboardItem | undefined;
      if (dashboard && !next.dashboards.some((d) => d.id === dashboard.id)) {
        next.dashboards.push(dashboard);
        next.activeDashboardId = dashboard.id;
        next.selectedWidgetId = dashboard.widgets[0]?.id ?? null;
      }
      break;
    }
    case 'UPDATE_DASHBOARD': {
      const dashId = (payload?.dashboardId as string) || next.activeDashboardId;
      const patch = (payload?.patch as Partial<DashboardItem>) || {};
      const idx = next.dashboards.findIndex((d) => d.id === dashId);
      if (idx !== -1) {
        next.dashboards[idx] = { ...next.dashboards[idx], ...patch, updatedAt: mutation.timestamp };
      }
      break;
    }
    case 'REMOVE_DASHBOARD': {
      const dashId = payload?.dashboardId as string;
      if (dashId && next.dashboards.length > 1) {
        next.dashboards = next.dashboards.filter((d) => d.id !== dashId);
        if (next.activeDashboardId === dashId) {
          next.activeDashboardId = next.dashboards[0].id;
          next.selectedWidgetId = next.dashboards[0].widgets[0]?.id ?? null;
        }
      }
      break;
    }
    case 'UPDATE_WORKFLOW': {
      if (payload) {
        next.workflow = { ...next.workflow, ...(payload as Partial<WorkspaceState['workflow']>), updatedAt: mutation.timestamp };
      }
      break;
    }
    case 'UPDATE_VIEWPORT': {
      if (payload) {
        next.viewport = { ...next.viewport, ...(payload as Partial<WorkspaceState['viewport']>) };
      }
      break;
    }
    case 'UPDATE_DRAFTS': {
      if (payload) {
        next.drafts = {
          ...next.drafts,
          ...(payload as Partial<WorkspaceState['drafts']>),
          formInputs: {
            ...next.drafts.formInputs,
            ...((payload.formInputs as Record<string, string>) || {}),
          },
          unsavedWidgetDrafts: {
            ...next.drafts.unsavedWidgetDrafts,
            ...((payload.unsavedWidgetDrafts as Record<string, string>) || {}),
          },
        };
      }
      break;
    }
    case 'UPDATE_FILTERS': {
      if (payload) {
        next.filters = { ...next.filters, ...(payload as Partial<WorkspaceState['filters']>) };
      }
      break;
    }
    case 'UPDATE_PREFERENCES': {
      if (payload) {
        next.preferences = { ...next.preferences, ...(payload as Partial<WorkspaceState['preferences']>) };
      }
      break;
    }
  }

  next.lastInteractionAt = mutation.timestamp;
  next.lastDeviceId = mutation.deviceId;
  next.lastSessionId = mutation.sessionId;
  return next;
}

export interface RecentFieldEdit {
  revision: number;
  fieldPath: string;
  deviceId: string;
  deviceName?: string;
  newValue: unknown;
}

export interface MergeEvaluationResult {
  nextState: WorkspaceState;
  autoMerged: boolean;
  conflicts: Array<Omit<SyncConflict, 'conflictId' | 'createdAt' | 'status'>>;
  appliedPaths: string[];
}

export function evaluateAndApplyMutation(params: {
  workspaceId: string;
  currentState: WorkspaceState;
  currentRevision: number;
  incomingMutation: StateMutation;
  recentEditsSinceBase: RecentFieldEdit[];
}): MergeEvaluationResult {
  const { workspaceId, currentState, currentRevision, incomingMutation, recentEditsSinceBase } = params;

  // Fast-forward: client is up-to-date
  if (incomingMutation.baseRevision >= currentRevision) {
    const nextState = applyMutationToState(currentState, incomingMutation);
    return {
      nextState,
      autoMerged: false,
      conflicts: [],
      appliedPaths: incomingMutation.fieldChanges.map((fc) => fc.path),
    };
  }

  // Client is behind: check field-level overlap for auto-merge vs conflict
  const fieldEditsMap = new Map<string, RecentFieldEdit>();
  for (const edit of recentEditsSinceBase) {
    fieldEditsMap.set(edit.fieldPath, edit);
  }

  // If mutation has explicit fieldChanges, evaluate each independently
  if (incomingMutation.fieldChanges.length > 0) {
    let workingState = cloneState(currentState);
    const conflicts: Array<Omit<SyncConflict, 'conflictId' | 'createdAt' | 'status'>> = [];
    const appliedPaths: string[] = [];

    for (const fc of incomingMutation.fieldChanges) {
      const remoteEdit = fieldEditsMap.get(fc.path);
      const isDifferentDevice = remoteEdit && remoteEdit.deviceId !== incomingMutation.deviceId;
      const valuesDiffer =
        remoteEdit && JSON.stringify(remoteEdit.newValue) !== JSON.stringify(fc.newValue);

      if (remoteEdit && isDifferentDevice && valuesDiffer) {
        // Real conflict on the same field! Preserve both versions without overwriting remote.
        const widgetMatch = fc.path.match(/^widget:(?:[^:]+:)?([^.]+)\./);
        conflicts.push({
          workspaceId,
          mutationId: incomingMutation.mutationId,
          fieldPath: fc.path,
          widgetId: widgetMatch ? widgetMatch[1] : undefined,
          localValue: fc.newValue,
          remoteValue: remoteEdit.newValue,
          baseRevision: incomingMutation.baseRevision,
          serverRevision: currentRevision,
          localDeviceId: incomingMutation.deviceId,
          remoteDeviceId: remoteEdit.deviceId,
          remoteDeviceName: remoteEdit.deviceName,
        });
      } else {
        // Disjoint field or same device: auto-merge!
        workingState = applyFieldChangeToState(workingState, fc);
        appliedPaths.push(fc.path);
      }
    }

    if (appliedPaths.length > 0) {
      workingState.lastInteractionAt = incomingMutation.timestamp;
      workingState.lastDeviceId = incomingMutation.deviceId;
      workingState.lastSessionId = incomingMutation.sessionId;
    }

    return {
      nextState: workingState,
      autoMerged: appliedPaths.length > 0 && conflicts.length === 0,
      conflicts,
      appliedPaths,
    };
  }

  // Fallback for structural ops without granular fieldChanges
  const nextState = applyMutationToState(currentState, incomingMutation);
  return {
    nextState,
    autoMerged: true,
    conflicts: [],
    appliedPaths: [incomingMutation.targetPath],
  };
}
