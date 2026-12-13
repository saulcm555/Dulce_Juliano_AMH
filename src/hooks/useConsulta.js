import { useCallback, useEffect, useRef, useState } from 'react';
import { useNegocio } from '../contexto/NegocioContext';
import { guardarEnCache, leerDeCache } from '../servicios/almacenamientoLocal';

/**
 * - `cargando`: primera carga, todavía no hay datos que mostrar.
 * - `error`: falló y no hay datos que mostrar; ofrecer Reintentar.
 * - `vacio`: la consulta salió bien pero no trajo resultados.
 * - `listo`: hay datos.
 * @typedef {'cargando' | 'error' | 'vacio' | 'listo'} EstadoConsulta
 */

/**
 * @template T
 * @typedef {Object} Consulta
 * @property {T | null} datos - Últimos datos de esta misma consulta. Se conservan mientras se recarga o si la
 *   recarga falla; al cambiar la clave (otro filtro) se descartan para no mostrar datos que no corresponden.
 * @property {EstadoConsulta} estado
 * @property {string | null} error - Mensaje del último fallo, aunque haya datos anteriores.
 * @property {boolean} actualizando - Recargando con datos ya en pantalla.
 * @property {string | null} guardadoEn - Fecha ISO en que se guardaron `datos` en el teléfono, si la API no
 *   respondió y se muestran los de la caché; null si los datos vienen del servidor en esta sesión.
 * @property {() => void} reintentar
 */

/** Una lista vacía o una respuesta paginada sin `datos` cuentan como vacías. */
function predeterminadoEsVacio(datos) {
  if (Array.isArray(datos)) return datos.length === 0;
  if (Array.isArray(datos?.datos)) return datos.datos.length === 0;
  return false;
}

/**
 * Carga datos de la API con estados de carga, error, vacío y reintento. Se repite cuando cambia
 * `clave` o cuando el contexto de negocio avisa un cambio guardado. Las respuestas que llegan
 * tarde (de una clave anterior) se descartan.
 *
 * Con `guardarSinConexion`, cada respuesta correcta se guarda en el teléfono; si después la API no
 * responde y no hay datos en pantalla, se muestran los guardados con el aviso del error. Un 401 no
 * usa la caché: la sesión terminó y la caché se borra.
 * @template T
 * @param {string} consulta - Identifica la consulta; incluye los filtros, por ejemplo `pedidos:{"estado":"listo"}`.
 * @param {() => Promise<T>} cargar
 * @param {{ esVacio?: (datos: T) => boolean, guardarSinConexion?: boolean }} [opciones]
 * @returns {Consulta<T>}
 */
export function useConsulta(consulta, cargar, { esVacio = predeterminadoEsVacio, guardarSinConexion = false } = {}) {
  const { version, revisarErrorSesion, cuentaId } = useNegocio();
  const clave = cuentaId ? `cuenta:${cuentaId}:${consulta}` : consulta;
  const [reintentos, setReintentos] = useState(0);
  // Cada carga tiene su identificador; mientras la respuesta guardada sea de otra, se está cargando.
  const solicitud = `${clave}#${version}#${reintentos}`;
  const [resultado, setResultado] = useState(
    /** @type {{ clave: string | null, datos: T | null, error: string | null, de: string | null, guardadoEn: string | null }} */
    ({ clave: null, datos: null, error: null, de: null, guardadoEn: null })
  );
  // La función cambia en cada render; se guarda aparte para que solo la solicitud decida cuándo recargar.
  const cargarActual = useRef(cargar);
  useEffect(() => {
    cargarActual.current = cargar;
  });

  useEffect(() => {
    let vigente = true;
    cargarActual.current()
      .then((datos) => {
        if (!vigente) return;
        setResultado({ clave, datos, error: null, de: solicitud, guardadoEn: null });
        if (guardarSinConexion) void guardarEnCache(clave, datos);
      })
      .catch(async (error) => {
        if (!vigente) return;
        revisarErrorSesion(error);
        const mensaje = error instanceof Error && error.message ? error.message : 'No se pudo cargar la información.';
        const sesionTerminada = /** @type {{ status?: number }} */ (error)?.status === 401;
        const respaldo = guardarSinConexion && !sesionTerminada ? await leerDeCache(clave) : null;
        if (!vigente) return;
        setResultado((actual) => {
          // Si ya había datos de esta consulta en pantalla, se conservan; si no, los del teléfono.
          if (actual.clave === clave && actual.datos !== null) return { ...actual, error: mensaje, de: solicitud };
          return {
            clave,
            datos: /** @type {T | null} */ (respaldo?.datos ?? null),
            error: mensaje,
            de: solicitud,
            guardadoEn: respaldo?.guardadoEn ?? null,
          };
        });
      });
    return () => {
      vigente = false;
    };
  }, [clave, solicitud, revisarErrorSesion, guardarSinConexion]);

  const reintentar = useCallback(() => setReintentos((actual) => actual + 1), []);

  const mismaClave = resultado.clave === clave;
  const datos = mismaClave ? resultado.datos : null;
  const error = mismaClave ? resultado.error : null;
  const guardadoEn = mismaClave ? resultado.guardadoEn : null;
  const cargando = resultado.de !== solicitud;
  /** @type {EstadoConsulta} */
  let estado;
  if (datos === null) estado = cargando ? 'cargando' : 'error';
  else estado = esVacio(datos) ? 'vacio' : 'listo';

  return { datos, estado, error, actualizando: cargando && datos !== null, guardadoEn, reintentar };
}
