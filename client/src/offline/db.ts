import Dexie, { type Table } from 'dexie';
import { StateMutation, WorkspaceState } from '@statesync/shared';

export interface LocalWorkspaceRecord {
  id: string;
  name: string;
  description: string;
  revision: number;
  state: WorkspaceState;
  lastSyncedAt: number;
  updatedAt: number;
}

export interface QueuedMutationRecord {
  mutationId: string;
  workspaceId: string;
  mutation: StateMutation;
  status: 'pending' | 'syncing' | 'failed';
  retries: number;
  nextRetryAt: number;
  createdAt: number;
  lastError?: string;
}

export interface SyncEventLog {
  id?: number;
  workspaceId: string;
  event: string;
  detail: string;
  timestamp: number;
  latencyMs?: number;
  payloadBytes?: number;
}

export interface DeviceMetaRecord {
  key: string;
  value: string;
}

class StateSyncDatabase extends Dexie {
  workspaces!: Table<LocalWorkspaceRecord, string>;
  mutations!: Table<QueuedMutationRecord, string>;
  syncLogs!: Table<SyncEventLog, number>;
  deviceMeta!: Table<DeviceMetaRecord, string>;

  constructor() {
    super('StateSyncDB');
    this.version(1).stores({
      workspaces: 'id, updatedAt',
      mutations: 'mutationId, workspaceId, status, createdAt, nextRetryAt',
      syncLogs: '++id, workspaceId, timestamp',
      deviceMeta: 'key',
    });
  }
}

export const localDb = new StateSyncDatabase();

export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await localDb.deviceMeta.get('deviceId');
  if (existing?.value) {
    return existing.value;
  }
  const newId = `dev-${crypto.randomUUID().slice(0, 10)}`;
  await localDb.deviceMeta.put({ key: 'deviceId', value: newId });
  return newId;
}

export async function getOrCreateSessionId(): Promise<string> {
  const existing = sessionStorage.getItem('statesync_session_id');
  if (existing) return existing;
  const newId = `sess-${crypto.randomUUID().slice(0, 10)}`;
  sessionStorage.setItem('statesync_session_id', newId);
  return newId;
}

export function detectDeviceMetadata(): { deviceName: string; browser: string; os: string } {
  const ua = navigator.userAgent;
  let browser = 'Browser';
  if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Safari')) browser = 'Safari';

  let os = 'Desktop';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
  return {
    deviceName: `${os} ${browser}${isMobile ? ' (Mobile)' : ''}`,
    browser,
    os,
  };
}
