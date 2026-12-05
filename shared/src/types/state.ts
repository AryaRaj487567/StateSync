export const CURRENT_SCHEMA_VERSION = 1;

export type WidgetType =
  | 'line_chart'
  | 'bar_chart'
  | 'pie_chart'
  | 'kpi_card'
  | 'text_editor'
  | 'notes'
  | 'task_checklist'
  | 'data_table'
  | 'calculator'
  | 'progress_tracker';

export interface ChartDataPoint {
  label: string;
  value: number;
  secondary?: number;
}

export interface TaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TableRowItem {
  id: string;
  metric: string;
  status: string;
  value: string;
}

export interface WidgetItem {
  id: string;
  type: WidgetType;
  title: string;
  color: string;
  w: number; // 1..12 grid cols or 1..3 span
  h: number; // 1..3 row span
  order: number;
  subtitle?: string;
  kpiValue?: string;
  kpiDelta?: string;
  chartData?: ChartDataPoint[];
  draftText?: string;
  notes?: string;
  tasks?: TaskItem[];
  tableRows?: TableRowItem[];
  calcExpression?: string;
  calcResult?: string;
  progressValue?: number;
  progressTarget?: number;
  updatedAt: number;
}

export interface DashboardItem {
  id: string;
  name: string;
  description: string;
  layoutMode: 'grid' | 'compact';
  widgets: WidgetItem[];
  updatedAt: number;
}

export type WorkflowStage =
  | 'project_details'
  | 'dashboard_layout'
  | 'widget_configuration'
  | 'data_configuration'
  | 'review_publish';

export interface WorkflowDraft {
  stage: WorkflowStage;
  projectName: string;
  projectDescription: string;
  targetAudience: string;
  layoutPreset: 'analytics' | 'operations' | 'executive' | 'custom';
  selectedWidgetTypes: WidgetType[];
  dataSourceType: 'sample' | 'realtime_stream' | 'manual_csv';
  refreshIntervalSec: number;
  completedStages: WorkflowStage[];
  validationErrors: Record<string, string>;
  isPublished: boolean;
  updatedAt: number;
}

export interface ViewportState {
  scrollX: number;
  scrollY: number;
  semanticAnchor: string | null;
  activeTab: string;
  activePanel: 'inspector' | 'workflow' | 'notes' | 'none';
  sidebarOpen: boolean;
}

export interface PartialAction {
  id: string;
  type: string;
  label: string;
  payload: Record<string, unknown>;
  startedAt: number;
}

export interface UndoEntry {
  id: string;
  label: string;
  timestamp: number;
  dashboards: DashboardItem[];
  activeDashboardId: string;
  selectedWidgetId: string | null;
}

export interface WorkspaceState {
  schemaVersion: number;
  navigation: {
    currentRoute: string;
    history: string[];
  };
  activeDashboardId: string;
  dashboards: DashboardItem[];
  selectedWidgetId: string | null;
  drafts: {
    globalNotes: string;
    formInputs: Record<string, string>;
    unsavedWidgetDrafts: Record<string, string>;
  };
  viewport: ViewportState;
  workflow: WorkflowDraft;
  calculations: {
    scratchExpression: string;
    scratchResult: string;
    history: Array<{ expr: string; result: string; ts: number }>;
  };
  preferences: {
    theme: 'dark' | 'light';
    compactMode: boolean;
    autoSync: boolean;
  };
  filters: {
    searchQuery: string;
    widgetTypeFilter: WidgetType | 'all';
  };
  partialActions: PartialAction[];
  roleContext: {
    role: 'owner' | 'editor' | 'viewer';
  };
  lastInteractionAt: number;
  lastDeviceId: string;
  lastSessionId: string;
}

export type MutationOpType =
  | 'SET_PATH'
  | 'UPDATE_WIDGET'
  | 'ADD_WIDGET'
  | 'REMOVE_WIDGET'
  | 'REORDER_WIDGETS'
  | 'UPDATE_DASHBOARD'
  | 'ADD_DASHBOARD'
  | 'REMOVE_DASHBOARD'
  | 'UPDATE_WORKFLOW'
  | 'UPDATE_VIEWPORT'
  | 'UPDATE_DRAFTS'
  | 'UPDATE_FILTERS'
  | 'UPDATE_PREFERENCES'
  | 'FULL_REPLACE';

export interface FieldChange {
  path: string; // dot-separated path or semantic key e.g. "widget:<id>.title"
  oldValue?: unknown;
  newValue?: unknown;
}

export interface StateMutation {
  mutationId: string;
  workspaceId: string;
  deviceId: string;
  sessionId: string;
  baseRevision: number;
  opType: MutationOpType;
  targetPath: string;
  payload?: unknown;
  fieldChanges: FieldChange[];
  timestamp: number;
  schemaVersion: number;
}

export interface SyncConflict {
  conflictId: string;
  workspaceId: string;
  mutationId: string;
  fieldPath: string;
  widgetId?: string;
  localValue: unknown;
  remoteValue: unknown;
  baseRevision: number;
  serverRevision: number;
  localDeviceId: string;
  localDeviceName?: string;
  remoteDeviceId: string;
  remoteDeviceName?: string;
  status: 'unresolved' | 'resolved_local' | 'resolved_remote' | 'resolved_merged';
  resolvedValue?: unknown;
  createdAt: string;
  resolvedAt?: string;
}

export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  browser: string;
  os: string;
  online: boolean;
  lastActiveAt: string;
  lastAcknowledgedRevision: number;
  currentWorkspaceId?: string;
  syncStatus: 'synced' | 'syncing' | 'offline' | 'conflict';
}
