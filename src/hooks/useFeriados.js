import { useCallback, useEffect, useState } from 'react';
import { consultarFeriados, ERROR_CONEXION_FERIADOS } from '../servicios/feriados';

/**
 * Consulta pública independiente de la sesión. No conserva datos de otro año y cancela al salir.
 * `null` evita consultar hasta que exista una fecha de entrega.
 * @param {number | null} anio
 */
export function useFeriados(anio) {
  const [intento, setIntento] = useState(0);
  const clave = `${anio}:${intento}`;
  const [resultado, setResultado] = useState(
    /** @type {{ clave: string, datos: import('../servicios/feriados').Feriado[] | null, error: string | null }} */
    ({ clave: '', datos: null, error: null })
  );

  useEffect(() => {
    if (anio === null) return;
    const controlador = new AbortController();
    consultarFeriados(anio, { signal: controlador.signal }).then(
      (datos) => {
        if (!controlador.signal.aborted) setResultado({ clave, datos, error: null });
      },
      (error) => {
        if (!controlador.signal.aborted) setResultado({
          clave, datos: null,
          error: error instanceof Error ? error.message : ERROR_CONEXION_FERIADOS,
        });
      }
    );
    return () => controlador.abort();
  }, [anio, clave]);

  const reintentar = useCallback(() => setIntento((actual) => actual + 1), []);
  const actual = resultado.clave === clave;
  const datos = actual ? resultado.datos : null;
  const error = actual ? resultado.error : null;
  /** @type {import('./useConsulta').EstadoConsulta} */
  const estado = error ? 'error' : datos === null ? 'cargando' : datos.length ? 'listo' : 'vacio';
  return { datos, error, estado, reintentar };
}
