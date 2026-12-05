import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../../server/src/config/db.js';
import { createApp } from '../../server/src/app.js';
import { sanitizeStateForSync } from '../../shared/src/index.js';

let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.USE_IN_MEMORY_DB = 'true';
  await connectDatabase();
  app = createApp();
});

afterAll(async () => {
  await disconnectDatabase();
});

describe('StateSync Engine & API Integration Tests', () => {
  let tokenA = '';
  let tokenB = '';
  let workspaceId = '';
  let deviceAId = 'dev-laptop-a';
  let deviceBId = 'dev-tablet-b';

  it('strips sensitive secret keys before state synchronization', () => {
    const dirty = {
      drafts: { globalNotes: 'Safe note', password: 'leaked', token: 'jwt-123', apiKey: 'sk-1' },
    };
    const clean = sanitizeStateForSync(dirty);
    expect(clean.drafts.globalNotes).toBe('Safe note');
    expect((clean.drafts as Record<string, unknown>).password).toBeUndefined();
    expect((clean.drafts as Record<string, unknown>).token).toBeUndefined();
    expect((clean.drafts as Record<string, unknown>).apiKey).toBeUndefined();
  });

  it('registers User A and User B and creates default workspace', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      name: 'Alice Engineer',
      email: 'alice@statesync.test',
      password: 'Password123!',
      deviceId: deviceAId,
      deviceName: 'Laptop A',
    });
    expect(resA.status).toBe(201);
    expect(resA.body.token).toBeTruthy();
    expect(resA.body.defaultWorkspaceId).toBeTruthy();
    tokenA = resA.body.token;
    workspaceId = resA.body.defaultWorkspaceId;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Bob Intruder',
      email: 'bob@statesync.test',
      password: 'Password123!',
      deviceId: 'dev-bob',
    });
    expect(resB.status).toBe(201);
    tokenB = resB.body.token;
  });

  it('Scenario 9: prevents User B from accessing or mutating User A workspace', async () => {
    const getRes = await request(app)
      .get(`/api/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getRes.status).toBe(404);

    const mutRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        mutationId: 'mut-unauth-1',
        workspaceId,
        deviceId: 'dev-bob',
        sessionId: 'sess-bob',
        baseRevision: 1,
        opType: 'SET_PATH',
        targetPath: 'drafts.globalNotes',
        payload: 'Hacked',
        fieldChanges: [{ path: 'drafts.globalNotes', newValue: 'Hacked' }],
        timestamp: Date.now(),
        schemaVersion: 1,
      });
    expect(mutRes.status).toBe(404);
  });

  it('Scenario 12: processes duplicate mutationId idempotently (applied only once)', async () => {
    const mutation = {
      mutationId: 'mut-idempotent-001',
      workspaceId,
      deviceId: deviceAId,
      sessionId: 'sess-a',
      baseRevision: 1,
      opType: 'UPDATE_WIDGET',
      targetPath: 'widget:dash-main:w-kpi-1.title',
      payload: { dashboardId: 'dash-main', widgetId: 'w-kpi-1', patch: { title: 'Uptime SLA' } },
      fieldChanges: [{ path: 'widget:dash-main:w-kpi-1.title', newValue: 'Uptime SLA' }],
      timestamp: Date.now(),
      schemaVersion: 1,
    };

    const first = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send(mutation);
    expect(first.status).toBe(200);
    expect(first.body.duplicate).toBe(false);
    expect(first.body.revision).toBe(2);

    const second = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send(mutation);
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);
    expect(second.body.revision).toBe(2);
  });

  it('Scenario 5: auto-merges non-conflicting concurrent edits from Device A and Device B', async () => {
    // Device A (at rev 2) updates widget title
    const resA = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        mutationId: 'mut-merge-a',
        workspaceId,
        deviceId: deviceAId,
        sessionId: 'sess-a',
        baseRevision: 2,
        opType: 'UPDATE_WIDGET',
        targetPath: 'widget:dash-main:w-kpi-1.title',
        payload: { dashboardId: 'dash-main', widgetId: 'w-kpi-1', patch: { title: 'Sync SLA 99.99%' } },
        fieldChanges: [{ path: 'widget:dash-main:w-kpi-1.title', newValue: 'Sync SLA 99.99%' }],
        timestamp: Date.now(),
        schemaVersion: 1,
      });
    expect(resA.status).toBe(200);
    expect(resA.body.revision).toBe(3);

    // Device B (still at stale baseRevision 2) updates a DIFFERENT field (color) on the same widget
    const resB = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        mutationId: 'mut-merge-b',
        workspaceId,
        deviceId: deviceBId,
        sessionId: 'sess-b',
        baseRevision: 2,
        opType: 'UPDATE_WIDGET',
        targetPath: 'widget:dash-main:w-kpi-1.color',
        payload: { dashboardId: 'dash-main', widgetId: 'w-kpi-1', patch: { color: '#10b981' } },
        fieldChanges: [{ path: 'widget:dash-main:w-kpi-1.color', newValue: '#10b981' }],
        timestamp: Date.now(),
        schemaVersion: 1,
      });
    expect(resB.status).toBe(200);
    expect(resB.body.autoMerged).toBe(true);
    expect(resB.body.conflicts).toHaveLength(0);
    expect(resB.body.revision).toBe(4);

    const widget = resB.body.state.dashboards[0].widgets.find((w: { id: string }) => w.id === 'w-kpi-1');
    expect(widget.title).toBe('Sync SLA 99.99%');
    expect(widget.color).toBe('#10b981');
  });

  it('Scenario 6: detects conflict on same-field concurrent edit and resolves via Conflict Center API', async () => {
    // Device A (at rev 4) changes title
    const resA = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        mutationId: 'mut-conf-a',
        workspaceId,
        deviceId: deviceAId,
        sessionId: 'sess-a',
        baseRevision: 4,
        opType: 'UPDATE_WIDGET',
        targetPath: 'widget:dash-main:w-kpi-1.title',
        payload: { dashboardId: 'dash-main', widgetId: 'w-kpi-1', patch: { title: 'Title From Laptop' } },
        fieldChanges: [{ path: 'widget:dash-main:w-kpi-1.title', newValue: 'Title From Laptop' }],
        timestamp: Date.now(),
        schemaVersion: 1,
      });
    expect(resA.status).toBe(200);
    expect(resA.body.revision).toBe(5);

    // Device B (stale baseRevision 4) changes the SAME title field
    const resB = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        mutationId: 'mut-conf-b',
        workspaceId,
        deviceId: deviceBId,
        sessionId: 'sess-b',
        baseRevision: 4,
        opType: 'UPDATE_WIDGET',
        targetPath: 'widget:dash-main:w-kpi-1.title',
        payload: { dashboardId: 'dash-main', widgetId: 'w-kpi-1', patch: { title: 'Title From Tablet' } },
        fieldChanges: [{ path: 'widget:dash-main:w-kpi-1.title', newValue: 'Title From Tablet' }],
        timestamp: Date.now(),
        schemaVersion: 1,
      });
    expect(resB.status).toBe(200);
    expect(resB.body.status).toBe('conflict');
    expect(resB.body.conflicts).toHaveLength(1);
    const conflictId = resB.body.conflicts[0].conflictId;

    // Resolve conflict with manual merge
    const resolveRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/conflicts/${conflictId}/resolve`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ resolution: 'resolved_merged', mergedValue: 'Unified Title' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.conflict.status).toBe('resolved_merged');
    const widget = resolveRes.body.state.dashboards[0].widgets.find((w: { id: string }) => w.id === 'w-kpi-1');
    expect(widget.title).toBe('Unified Title');
  });

  it('Scenario 7 & 8: persists workflow stage and restores previous snapshot non-destructively', async () => {
    // Update workflow to stage 3
    const wfRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/mutations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        mutationId: 'mut-wf-stage3',
        workspaceId,
        deviceId: deviceAId,
        sessionId: 'sess-a',
        baseRevision: 6,
        opType: 'UPDATE_WORKFLOW',
        targetPath: 'workflow',
        payload: { stage: 'widget_configuration', projectName: 'Recovered Project' },
        fieldChanges: [
          { path: 'workflow.stage', newValue: 'widget_configuration' },
          { path: 'workflow.projectName', newValue: 'Recovered Project' },
        ],
        timestamp: Date.now(),
        schemaVersion: 1,
      });
    expect(wfRes.status).toBe(200);
    expect(wfRes.body.state.workflow.stage).toBe('widget_configuration');

    // Fetch history and restore earliest snapshot (rev 1)
    const histRes = await request(app)
      .get(`/api/workspaces/${workspaceId}/history`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.snapshots.length).toBeGreaterThanOrEqual(2);
    const oldestSnap = histRes.body.snapshots[histRes.body.snapshots.length - 1];

    const restoreRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/restore/${oldestSnap.id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.revision).toBeGreaterThan(wfRes.body.revision);

    // History is preserved (new snapshot appended)
    const histAfter = await request(app)
      .get(`/api/workspaces/${workspaceId}/history`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(histAfter.body.snapshots.length).toBeGreaterThan(histRes.body.snapshots.length);
  });
});
