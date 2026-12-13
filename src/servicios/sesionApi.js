import { ErrorApi, MENSAJE_SESION_TERMINADA, solicitar } from './api';
import { obtenerToken } from './tokenSesion';

/**
 * Igual que `solicitar()`, pero agrega el token guardado de la sesión. Sin token responde como
 * la API (401), así quien llama trata los dos casos igual: volver al login.
 * @param {string} ruta
 * @param {Omit<Parameters<typeof solicitar>[1], 'token'>} [opciones]
 */
export async function solicitarConSesion(ruta, opciones = {}) {
  const token = await obtenerToken();
  if (!token) throw new ErrorApi(MENSAJE_SESION_TERMINADA, 401);
  return solicitar(ruta, { ...opciones, token });
}

/** Parte de una ruta a partir de un id, sin permitir que cambie la ruta (`../`, `?`). */
export const segmento = (/** @type {number | string} */ id) => encodeURIComponent(String(id));
