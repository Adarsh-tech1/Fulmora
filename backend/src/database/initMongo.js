import { connectDatabase, disconnectDatabase } from '../config/database.js';

try {
  await connectDatabase();
  console.log('MongoDB model indexes are ready. No SQL data was migrated.');
} catch (error) {
  console.error(`MongoDB initialization failed (${error.name || 'DATABASE_ERROR'}). Check MongoDB availability and backend configuration.`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
