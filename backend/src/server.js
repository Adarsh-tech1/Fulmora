import { app } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';

try {
  await connectDatabase();
} catch (error) {
  const reason = error.name === 'MongoServerSelectionError'
    ? 'MongoDB is unavailable at the configured address.'
    : error.name === 'MongoServerError' && error.code === 18
      ? 'MongoDB rejected the configured credentials.'
      : 'MongoDB connection settings are invalid or the connection failed.';
  console.error(`FULMORA API startup failed (${error.name || 'MongoError'}): ${reason}`);
  process.exit(1);
}
const server = app.listen(env.PORT, () => console.log(`FULMORA API listening on http://localhost:${env.PORT}`));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  }));
}
