import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Se identifica el formato por sus primeros bytes: el Content-Type lo decide el cliente y no es confiable.
const FORMATOS = [
  { extension: 'jpg', mime: 'image/jpeg', coincide: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { extension: 'png', mime: 'image/png', coincide: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { extension: 'webp', mime: 'image/webp', coincide: (b) => b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' },
];
const NOMBRE_VALIDO = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const detectarFormato = (buffer) => FORMATOS.find((formato) => formato.coincide(buffer)) ?? null;

/** Guarda imágenes en disco con nombres aleatorios; el nombre original del archivo nunca se usa. */
export function crearAlmacenamientoImagenes(directorio) {
  mkdirSync(directorio, { recursive: true });

  const rutaSegura = (nombre) => {
    if (!NOMBRE_VALIDO.test(nombre)) throw new Error('Nombre de imagen inválido.');
    return path.join(directorio, nombre);
  };

  return {
    async guardar(buffer, formato) {
      const nombre = `${randomUUID()}.${formato.extension}`;
      await writeFile(rutaSegura(nombre), buffer, { flag: 'wx', mode: 0o600 });
      return nombre;
    },
    ruta: rutaSegura,
    mime: (nombre) => FORMATOS.find((formato) => nombre.endsWith(`.${formato.extension}`)).mime,
    async eliminar(nombre) {
      if (!nombre) return;
      try {
        await unlink(rutaSegura(nombre));
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    },
  };
}
