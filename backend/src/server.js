import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env, validateEnv } from './config/env.js';
import { validateSecurityConfig } from './config/security.config.js';

try {
  validateEnv();
  validateSecurityConfig();
} catch (error) {
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'config_validation_failed',
      message: error.message,
      timestamp: new Date().toISOString(),
    })
  );
  process.exit(1);
}

await connectDatabase();

const server = app.listen(env.port, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      event: 'server_started',
      service: 'facevision-backend',
      environment: env.nodeEnv,
      port: env.port,
      timestamp: new Date().toISOString(),
    })
  );
});

async function gracefulShutdown(signal) {
  console.log(
    JSON.stringify({
      level: 'info',
      event: 'server_shutdown',
      signal,
      timestamp: new Date().toISOString(),
    })
  );
  await disconnectDatabase();
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
