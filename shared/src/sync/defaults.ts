import {
  CURRENT_SCHEMA_VERSION,
  DashboardItem,
  WidgetItem,
  WorkspaceState,
} from '../types/state.js';

export function createSampleWidgets(): WidgetItem[] {
  const now = Date.now();
  return [
    {
      id: 'w-kpi-1',
      type: 'kpi_card',
      title: 'Sync Reliability',
      subtitle: 'Last 30 days',
      color: '#3b82f6',
      w: 1,
      h: 1,
      order: 0,
      kpiValue: '99.98%',
      kpiDelta: '+0.42% vs prev',
      updatedAt: now,
    },
    {
      id: 'w-kpi-2',
      type: 'kpi_card',
      title: 'Active Devices',
      subtitle: 'Cross-device sessions',
      color: '#06b6d4',
      w: 1,
      h: 1,
      order: 1,
      kpiValue: '1,428',
      kpiDelta: '+18.4% this week',
      updatedAt: now,
    },
    {
      id: 'w-progress-1',
      type: 'progress_tracker',
      title: 'Q4 Migration Rollout',
      color: '#10b981',
      w: 1,
      h: 1,
      order: 2,
      progressValue: 74,
      progressTarget: 100,
      subtitle: '74 / 100 regions synced',
      updatedAt: now,
    },
    {
      id: 'w-line-1',
      type: 'line_chart',
      title: 'State Sync Throughput (ops/min)',
      color: '#3b82f6',
      w: 2,
      h: 1,
      order: 3,
      chartData: [
        { label: '09:00', value: 420, secondary: 380 },
        { label: '10:00', value: 680, secondary: 590 },
        { label: '11:00', value: 890, secondary: 720 },
        { label: '12:00', value: 760, secondary: 690 },
        { label: '13:00', value: 1120, secondary: 940 },
        { label: '14:00', value: 1340, secondary: 1180 },
      ],
      updatedAt: now,
    },
    {
      id: 'w-bar-1',
      type: 'bar_chart',
      title: 'Offline Queue Recovery by Platform',
      color: '#06b6d4',
      w: 1,
      h: 1,
      order: 4,
      chartData: [
        { label: 'Desktop', value: 540 },
        { label: 'Tablet', value: 310 },
        { label: 'Mobile', value: 420 },
        { label: 'PWA', value: 275 },
      ],
      updatedAt: now,
    },
    {
      id: 'w-pie-1',
      type: 'pie_chart',
      title: 'Mutation Resolution Breakdown',
      color: '#8b5cf6',
      w: 1,
      h: 1,
      order: 5,
      chartData: [
        { label: 'Fast-Forward', value: 78 },
        { label: 'Auto-Merged', value: 18 },
        { label: 'Manual Conflict', value: 4 },
      ],
      updatedAt: now,
    },
    {
      id: 'w-notes-1',
      type: 'notes',
      title: 'Architecture Scratchpad',
      color: '#f59e0b',
      w: 1,
      h: 1,
      order: 6,
      draftText:
        'Verify offline queue replay order after laptop sleep -> tablet wakeup. Check semantic scroll anchor restoration.',
      updatedAt: now,
    },
    {
      id: 'w-tasks-1',
      type: 'task_checklist',
      title: 'Release Readiness Checklist',
      color: '#10b981',
      w: 1,
      h: 1,
      order: 7,
      tasks: [
        { id: 't-1', text: 'IndexedDB mutation queue verified', done: true },
        { id: 't-2', text: 'Socket.IO reconnect backoff tested', done: true },
        { id: 't-3', text: 'Conflict Resolution Center QA', done: false },
      ],
      updatedAt: now,
    },
    {
      id: 'w-calc-1',
      type: 'calculator',
      title: 'Capacity Estimator',
      color: '#ec4899',
      w: 1,
      h: 1,
      order: 8,
      calcExpression: '1250 * 24',
      calcResult: '30000',
      updatedAt: now,
    },
    {
      id: 'w-table-1',
      type: 'data_table',
      title: 'Node Synchronization Health',
      color: '#3b82f6',
      w: 2,
      h: 1,
      order: 9,
      tableRows: [
        { id: 'r-1', metric: 'US-East Primary', status: 'Synced', value: '14 ms' },
        { id: 'r-2', metric: 'EU-West Edge', status: 'Synced', value: '28 ms' },
        { id: 'r-3', metric: 'AP-South Replica', status: 'Reconciling', value: '41 ms' },
      ],
      updatedAt: now,
    },
  ];
}

export function createDefaultDashboard(id = 'dash-main', name = 'Operations Command Center'): DashboardItem {
  return {
    id,
    name,
    description: 'Real-time operational telemetry and cross-device workflow workspace',
    layoutMode: 'grid',
    widgets: createSampleWidgets(),
    updatedAt: Date.now(),
  };
}

export function createBlankDashboard(id = 'dash-main', name = 'Untitled Dashboard'): DashboardItem {
  return {
    id,
    name,
    description: 'Clean workspace ready for custom widgets',
    layoutMode: 'grid',
    widgets: [],
    updatedAt: Date.now(),
  };
}

export function createDefaultWorkspaceState(
  template: 'default' | 'blank' | 'analytics' = 'default',
  deviceId = 'device-init',
  sessionId = 'session-init'
): WorkspaceState {
  const now = Date.now();
  const dashboard =
    template === 'blank'
      ? createBlankDashboard('dash-main', 'New Workspace')
      : createDefaultDashboard('dash-main', 'Operations Command Center');

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    navigation: {
      currentRoute: '/editor',
      history: ['/dashboard', '/editor'],
    },
    activeDashboardId: dashboard.id,
    dashboards: [dashboard],
    selectedWidgetId: dashboard.widgets[0]?.id ?? null,
    drafts: {
      globalNotes: '',
      formInputs: {},
      unsavedWidgetDrafts: {},
    },
    viewport: {
      scrollX: 0,
      scrollY: 0,
      semanticAnchor: null,
      activeTab: 'canvas',
      activePanel: 'inspector',
      sidebarOpen: true,
    },
    workflow: {
      stage: 'project_details',
      projectName: 'Q4 Telemetry Hub',
      projectDescription: 'Cross-device operational dashboard with live sync diagnostics',
      targetAudience: 'Engineering & Operations Teams',
      layoutPreset: 'analytics',
      selectedWidgetTypes: ['line_chart', 'kpi_card', 'task_checklist'],
      dataSourceType: 'sample',
      refreshIntervalSec: 30,
      completedStages: [],
      validationErrors: {},
      isPublished: false,
      updatedAt: now,
    },
    calculations: {
      scratchExpression: '',
      scratchResult: '',
      history: [],
    },
    preferences: {
      theme: 'dark',
      compactMode: false,
      autoSync: true,
    },
    filters: {
      searchQuery: '',
      widgetTypeFilter: 'all',
    },
    partialActions: [],
    roleContext: {
      role: 'owner',
    },
    lastInteractionAt: now,
    lastDeviceId: deviceId,
    lastSessionId: sessionId,
  };
}
