import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connect to MongoDB using MONGODB_URI or an optional in-memory MongoDB instance
 * when USE_IN_MEMORY_DB=true (useful for automated tests and zero-setup demos).
 */
export async function connectDatabase(overrideUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let targetUri = overrideUri || env.mongoUri;

  if (!overrideUri && env.useInMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    targetUri = memoryServer.getUri();
    console.log(`[db] Started in-memory MongoDB instance at ${targetUri}`);
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(targetUri);
  console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
  return mongoose.connection;
}

/**
 * Gracefully close Mongoose and stop any in-memory MongoDB server.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
