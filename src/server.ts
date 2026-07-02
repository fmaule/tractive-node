import { buildApp } from './app';
import { type AppConfig, loadConfig } from './config';

async function main(): Promise<void> {
  let config: AppConfig;
  try {
    config = loadConfig();
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }

  const app = buildApp(config);

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info(`Received ${signal}, shutting down`);
    await app.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    app.log.error({ err: reason }, 'Unhandled rejection');
  });

  try {
    await app.listen({ port: config.port, host: '0.0.0.0' });
    app.log.info(`Swagger UI available at http://localhost:${config.port}/api`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

void main();
