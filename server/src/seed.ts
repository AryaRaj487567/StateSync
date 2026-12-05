import bcrypt from 'bcryptjs';
import { createDefaultWorkspaceState } from '@statesync/shared';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { UserModel } from './models/User.js';
import { WorkspaceModel } from './models/Workspace.js';
import { WorkspaceSnapshotModel } from './models/WorkspaceSnapshot.js';
import { DeviceModel } from './models/Device.js';

async function seed() {
  await connectDatabase();

  const demoEmail = 'demo@statesync.dev';
  let user = await UserModel.findOne({ email: demoEmail });
  if (!user) {
    const passwordHash = await bcrypt.hash('StateSyncDemo2026!', 10);
    user = await UserModel.create({
      name: 'Alex Rivera (Demo)',
      email: demoEmail,
      passwordHash,
      role: 'user',
    });
    console.log('[Seed] Created demo user:', demoEmail);
  }

  const existingWs = await WorkspaceModel.findOne({ ownerId: user._id });
  if (!existingWs) {
    const state = createDefaultWorkspaceState('default', 'dev-laptop-01', 'seed-session');
    const ws = await WorkspaceModel.create({
      ownerId: user._id,
      name: 'Operations Command Center',
      description: 'Preconfigured StateSync demonstration workspace',
      revision: 1,
      schemaVersion: 1,
      state,
      lastDeviceId: 'dev-laptop-01',
    });
    await WorkspaceSnapshotModel.create({
      workspaceId: ws._id,
      ownerId: user._id,
      revision: 1,
      schemaVersion: 1,
      label: 'Seed Baseline Snapshot',
      deviceId: 'dev-laptop-01',
      state,
    });
    console.log('[Seed] Created demo workspace:', ws._id.toString());
  }

  await DeviceModel.findOneAndUpdate(
    { userId: user._id, deviceId: 'dev-laptop-01' },
    {
      $set: {
        deviceName: 'MacBook Pro 16" (Primary)',
        browser: 'Chrome 132',
        os: 'macOS',
        online: false,
        lastAcknowledgedRevision: 1,
        syncStatus: 'synced',
      },
    },
    { upsert: true }
  );

  await disconnectDatabase();
  console.log('[Seed] Completed.');
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
