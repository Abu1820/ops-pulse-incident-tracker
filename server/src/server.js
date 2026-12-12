import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { seedDemoDatabase } from './services/seedService.js';

async function bootstrap() {
  await connectDatabase();

  if (env.seedDemoData) {
    await seedDemoDatabase();
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[server] OpsPulse API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
