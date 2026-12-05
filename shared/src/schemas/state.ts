import { z } from 'zod';

export const WidgetTypeSchema = z.enum([
  'line_chart',
  'bar_chart',
  'pie_chart',
  'kpi_card',
  'text_editor',
  'notes',
  'task_checklist',
  'data_table',
  'calculator',
  'progress_tracker',
]);

export const WorkflowStageSchema = z.enum([
  'project_details',
  'dashboard_layout',
  'widget_configuration',
  'data_configuration',
  'review_publish',
]);

export const FieldChangeSchema = z.object({
  path: z.string().min(1).max(300),
  oldValue: z.unknown().optional(),
  newValue: z.unknown(),
});

export const StateMutationSchema = z.object({
  mutationId: z.string().min(6).max(128),
  workspaceId: z.string().min(1).max(128),
  deviceId: z.string().min(1).max(128),
  sessionId: z.string().min(1).max(128),
  baseRevision: z.number().int().min(0),
  opType: z.enum([
    'SET_PATH',
    'UPDATE_WIDGET',
    'ADD_WIDGET',
    'REMOVE_WIDGET',
    'REORDER_WIDGETS',
    'UPDATE_DASHBOARD',
    'ADD_DASHBOARD',
    'REMOVE_DASHBOARD',
    'UPDATE_WORKFLOW',
    'UPDATE_VIEWPORT',
    'UPDATE_DRAFTS',
    'UPDATE_FILTERS',
    'UPDATE_PREFERENCES',
    'FULL_REPLACE',
  ]),
  targetPath: z.string().min(1).max(300),
  payload: z.unknown(),
  fieldChanges: z.array(FieldChangeSchema).max(100),
  timestamp: z.number().positive(),
  schemaVersion: z.number().int().min(1),
});

export const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
});

export const LoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
  deviceName: z.string().max(120).optional(),
  browser: z.string().max(80).optional(),
  os: z.string().max(80).optional(),
});

export const CreateWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().max(500).optional(),
  template: z.enum(['default', 'blank', 'analytics']).optional(),
});

export const ResolveConflictSchema = z.object({
  resolution: z.enum(['resolved_local', 'resolved_remote', 'resolved_merged']),
  mergedValue: z.unknown().optional(),
});
