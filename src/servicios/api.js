import { registrarEventoTecnico } from './registroTecnico';
import { API_URL } from '../config/api';

const TIEMPO_LIMITE_MS = 15000;

export const MENSAJE_SIN_CONEXION = 'No pudimos conectar con el servidor. Revisa tu conexión y reintenta.';
export const MENSAJE_TIEMPO_AGOTADO = 'El servidor tardó demasiado en responder. Revisa la conexión y reintenta.';
export const MENSAJE_SESION_TERMINADA = 'Tu sesión terminó. Inicia sesión nuevamente.';

/** Mensajes para cuando la API no envía `message` o no debe mostrarse (5xx). */
const MENSAJES_POR_ESTADO = {
  400: 'Revisa los datos enviados.',
  401: MENSAJE_SESION_TERMINADA,
  403: 'No tienes permiso para esta acción.',
  404: 'No encontramos lo que buscas. Puede que se haya eliminado.',
  409: 'No se pudo completar la acción por una regla del negocio.',
  413: 'La imagen supera el tamaño permitido.',
  415: 'Formato de imagen no admitido. Usa JPG, PNG o WEBP.',
  429: 'Demasiados intentos. Intenta de nuevo más tarde.',
};
const MENSAJE_SERVIDOR = 'El servidor no pudo completar la solicitud. Reintenta en un momento.';

/** Error de una llamada a la API. `status` es 0 cuando no hubo respuesta (sin red o tiempo agotado). */
export class ErrorApi extends Error {
  /**
   * @param {string} message - Texto en español apto para mostrar al usuario.
   * @param {number} [status]
   * @param {Record<string, string>} [errores] - Mensaje por campo en los 400 de validación.
   */
  constructor(message, status = 0, errores = {}) {
    super(message);
    this.name = 'ErrorApi';
    this.status = status;
    this.errores = errores;
  }

  get sinConexion() {
    return this.status === 0;
  }

  get sesionTerminada() {
    return this.status === 401;
  }
}

/**
 * Arma la ruta con su consulta. Omite valores vacíos y une los arreglos con comas,
 * como espera la API (`estado=pendiente,listo`).
 * @param {string} ruta
 * @param {Record<string, unknown>} [consulta]
 */
export function construirRuta(ruta, consulta) {
  const partes = Object.entries(consulta ?? {})
    .map(([clave, valor]) => [clave, Array.isArray(valor) ? valor.join(',') : valor])
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([clave, valor]) => `${encodeURIComponent(String(clave))}=${encodeURIComponent(String(valor))}`);
  return partes.length ? `${ruta}?${partes.join('&')}` : ruta;
}

async function leerCuerpoError(respuesta) {
  try {
    const cuerpo = await respuesta.json();
    return cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  } catch {
    return {};
  }
}

/** Solo se muestran textos de la API en errores esperados; nunca en 5xx. */
function errorDesdeRespuesta(status, cuerpo) {
  const errores = cuerpo.errores && typeof cuerpo.errores === 'object' ? cuerpo.errores : {};
  if (status >= 500 || !(status in MENSAJES_POR_ESTADO)) return new ErrorApi(MENSAJE_SERVIDOR, status);
  const delServidor = status !== 401 && typeof cuerpo.message === 'string' && cuerpo.message.trim();
  return new ErrorApi(delServidor || MENSAJES_POR_ESTADO[status], status, errores);
}

/**
 * Llama a la API de Dulce Juliano y devuelve el JSON de la respuesta (null si no hay contenido).
 * Lanza siempre `ErrorApi` con un mensaje listo para mostrar.
 * @param {string} ruta - Por ejemplo "/pedidos".
 * @param {{
 *   metodo?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
 *   token?: string,
 *   cuerpo?: unknown,
 *   formulario?: FormData,
 *   consulta?: Record<string, unknown>,
 *   tiempoLimiteMs?: number,
 *   claveOperacion?: string,
 *   revision?: number,
 * }} [opciones]
 */
export async function solicitar(ruta, opciones = {}) {
  if (!API_URL) throw new ErrorApi('Configura el servidor antes de continuar.', 400);
  const { metodo = 'GET', token, cuerpo, formulario, consulta, tiempoLimiteMs = TIEMPO_LIMITE_MS } = opciones;
  const headers = /** @type {Record<string, string>} */ ({});
  if (opciones.revision) headers['X-Revision'] = String(opciones.revision);
  if (opciones.claveOperacion) headers['Idempotency-Key'] = opciones.claveOperacion;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';

  const controller = new AbortController();
  let agotado = false;
  const temporizador = setTimeout(() => {
    agotado = true;
    controller.abort();
  }, tiempoLimiteMs);
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${construirRuta(ruta, consulta)}`, {
      method: metodo,
      headers,
      body: formulario ?? (cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined),
      signal: controller.signal,
    });
  } catch {
    void registrarEventoTecnico({ servicio: 'negocio', categoria: agotado ? 'timeout' : 'red' });
    throw new ErrorApi(agotado ? MENSAJE_TIEMPO_AGOTADO : MENSAJE_SIN_CONEXION);
  } finally {
    clearTimeout(temporizador);
  }

  if (!respuesta.ok) {
    void registrarEventoTecnico({ servicio: 'negocio', categoria: 'http', estadoHttp: respuesta.status });
    throw errorDesdeRespuesta(respuesta.status, await leerCuerpoError(respuesta));
  }
  if (respuesta.status === 204) return null;
  try {
    return await respuesta.json();
  } catch {
    void registrarEventoTecnico({ servicio: 'negocio', categoria: 'respuesta', estadoHttp: respuesta.status });
    throw new ErrorApi('El servidor devolvió una respuesta que no se pudo leer.', respuesta.status);
  }
}
