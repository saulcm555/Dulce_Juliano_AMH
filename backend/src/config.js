import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const backendRoot = fileURLToPath(new URL('../', import.meta.url));

export function loadConfig(env = process.env) {
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET) < 32) {
    throw new Error('Configura JWT_SECRET con al menos 32 bytes en backend/.env; ejecuta npm run setup.');
  }
  const port = Number(env.PORT || 3000);
  const tokenTtlSeconds = Number(env.TOKEN_TTL_SECONDS || 3600);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválido.');
  if (!Number.isInteger(tokenTtlSeconds) || tokenTtlSeconds < 1) throw new Error('TOKEN_TTL_SECONDS inválido.');
  return {
    jwtSecret: env.JWT_SECRET,
    port,
    host: env.HOST || '0.0.0.0',
    tokenTtlSeconds,
    databasePath: path.resolve(backendRoot, env.DATABASE_PATH || './data/dulce-juliano.sqlite'),
    corsOrigins: env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean) || [],
  };
}
