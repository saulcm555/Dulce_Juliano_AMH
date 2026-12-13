import { registrarEventoTecnico } from './registroTecnico';

let falloAnterior = false;
const BASE_URL = 'https://nagerholidays.com/api/v4/Holidays/EC';
export const TIEMPO_LIMITE_FERIADOS_MS = 10000;

/** @typedef {{ fecha: string, nombre: string }} Feriado */

export const ERROR_CONEXION_FERIADOS = 'No se pudieron consultar los feriados. Revisa tu conexión y reintenta.';
export const ERROR_TIEMPO_FERIADOS = 'La consulta de feriados tardó demasiado. Vuelve a intentarlo.';
const ERROR_RESPUESTA = 'El servicio de feriados devolvió datos inesperados. Vuelve a intentarlo.';

/** Valida una fecha civil sin convertirla a UTC ni aceptar días inexistentes. */
function fechaValida(fecha, anio) {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const [a, m, d] = fecha.split('-').map(Number);
  const comprobacion = new Date(0);
  comprobacion.setFullYear(a, m - 1, d);
  return a === anio && comprobacion.getFullYear() === a
    && comprobacion.getMonth() === m - 1 && comprobacion.getDate() === d;
}

/**
 * Adaptador de Nager.Date v4. Solo devuelve feriados públicos nacionales de Ecuador.
 * No usa el cliente HTTP privado: nunca envía JWT ni datos del negocio a terceros.
 * @param {number} anio
 * @param {{ signal?: AbortSignal }} [opciones]
 * @returns {Promise<Feriado[]>}
 */
export async function consultarFeriados(anio, { signal } = {}) {
  if (!Number.isInteger(anio) || anio < 1 || anio > 9999) throw new Error('El año de los feriados no es válido.');
  const controlador = new AbortController();
  const cancelar = () => controlador.abort();
  signal?.addEventListener('abort', cancelar);
  if (signal?.aborted) controlador.abort();
  let agotado = false;
  const temporizador = setTimeout(() => {
    agotado = true;
    controlador.abort();
  }, TIEMPO_LIMITE_FERIADOS_MS);

  let estadoHttp = 0;
  try {
    const respuesta = await fetch(`${BASE_URL}/${anio}`, {
      signal: controlador.signal,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    });
    estadoHttp = respuesta.status;
    if (!respuesta.ok) throw new Error(ERROR_CONEXION_FERIADOS);
    const datos = await respuesta.json();
    if (!Array.isArray(datos) || !datos.every((f) =>
      fechaValida(f?.date, anio) && f.countryCode === 'EC'
      && typeof f.name === 'string' && f.name.trim()
      && typeof f.nationalHoliday === 'boolean'
      && Array.isArray(f.holidayTypes) && f.holidayTypes.every((tipo) => typeof tipo === 'string')
    )) throw new Error(ERROR_RESPUESTA);

    const feriados = datos.filter((f) => f.nationalHoliday && f.holidayTypes.includes('Public'))
      .map((f) => ({ fecha: f.date, nombre: f.name.trim() }));
    const unicos = new Map(feriados.map((f) => [`${f.fecha}:${f.nombre}`, f]));
    if (falloAnterior) {
      void registrarEventoTecnico({ servicio: 'feriados', categoria: 'recuperacion', estadoHttp });
      falloAnterior = false;
    }
    return [...unicos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre));
  } catch (error) {
    if (signal?.aborted) {
      const cancelacion = new Error('Consulta cancelada.');
      cancelacion.name = 'AbortError';
      throw cancelacion;
    }
    falloAnterior = true;
    void registrarEventoTecnico({ servicio: 'feriados', estadoHttp,
      categoria: agotado ? 'timeout' : estadoHttp >= 400 ? 'http' : estadoHttp ? 'respuesta' : 'red' });
    if (agotado) throw new Error(ERROR_TIEMPO_FERIADOS);
    if (error instanceof Error && error.message === ERROR_RESPUESTA) throw error;
    throw new Error(ERROR_CONEXION_FERIADOS);
  } finally {
    clearTimeout(temporizador);
    signal?.removeEventListener('abort', cancelar);
  }
}
