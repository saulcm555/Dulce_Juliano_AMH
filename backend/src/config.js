import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const backendRoot = fileURLToPath(new URL('../', import.meta.url));

const OFFSET_ZONA = /^[+-](0\d|1[0-4]):[0-5]\d$/;

export function loadConfig(env = process.env) {
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET) < 32) {
    throw new Error('Configura JWT_SECRET con al menos 32 bytes en backend/.env; ejecuta npm run setup.');
  }
  const port = Number(env.PORT || 3000);
  const tokenTtlSeconds = Number(env.TOKEN_TTL_SECONDS || 3600);
  const maxImagenMb = Number(env.MAX_IMAGEN_MB || 5);
  const offsetZonaHoraria = env.OFFSET_ZONA_HORARIA || '-05:00';
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválido.');
  if (!Number.isInteger(tokenTtlSeconds) || tokenTtlSeconds < 1) throw new Error('TOKEN_TTL_SECONDS inválido.');
  if (!(maxImagenMb > 0 && maxImagenMb <= 20)) throw new Error('MAX_IMAGEN_MB debe estar entre 0 y 20.');
  if (!OFFSET_ZONA.test(offsetZonaHoraria)) throw new Error('OFFSET_ZONA_HORARIA debe tener el formato ±hh:mm.');
  return {
    jwtSecret: env.JWT_SECRET,
    invitacion: env.CODIGO_INVITACION?.trim() || '',
    port,
    host: env.HOST || '0.0.0.0',
    tokenTtlSeconds,
    databasePath: path.resolve(backendRoot, env.DATABASE_PATH || './data/dulce-juliano.sqlite'),
    imagenesPath: path.resolve(backendRoot, env.IMAGENES_PATH || './data/imagenes'),
    maxImagenBytes: Math.round(maxImagenMb * 1024 * 1024),
    // Ecuador continental no tiene horario de verano: -05:00 todo el año.
    offsetZonaHoraria,
    corsOrigins: env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean) || [],
  };
}
