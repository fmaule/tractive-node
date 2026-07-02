import 'dotenv/config';

export interface AppConfig {
  port: number;
  tractiveEmail: string;
  tractivePassword: string;
  nodeEnv: string;
}

/**
 * Validates required environment variables and returns a typed config object.
 * Fails fast (throws) at startup instead of lazily failing on the first
 * request that happens to need TRACTIVE_EMAIL/TRACTIVE_PASSWORD.
 */
export function loadConfig(): AppConfig {
  const missing: string[] = [];

  const tractiveEmail = process.env.TRACTIVE_EMAIL;
  if (!tractiveEmail) missing.push('TRACTIVE_EMAIL');

  const tractivePassword = process.env.TRACTIVE_PASSWORD;
  if (!tractivePassword) missing.push('TRACTIVE_PASSWORD');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const portRaw = process.env.PORT ?? '3002';
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${portRaw}" (must be a positive integer)`);
  }

  return {
    port,
    tractiveEmail: tractiveEmail as string,
    tractivePassword: tractivePassword as string,
    nodeEnv: process.env.NODE_ENV ?? 'development',
  };
}
