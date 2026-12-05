import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer: MongoMemoryServer | null = null;

export async function connectDatabase(): Promise<string> {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection.host;
  }

  if (env.useInMemoryDb || !env.mongodbUri) {
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log(`[DB] Connected to in-memory MongoDB (${uri})`);
    return uri;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 4000,
    });
    console.log('[DB] Connected to MongoDB');
    return env.mongodbUri;
  } catch (err) {
    if (env.nodeEnv !== 'production') {
      console.warn('[DB] Primary MongoDB unreachable in dev, falling back to mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const uri = memoryServer.getUri();
      await mongoose.connect(uri);
      console.log(`[DB] Connected to fallback in-memory MongoDB (${uri})`);
      return uri;
    }
    throw err;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
