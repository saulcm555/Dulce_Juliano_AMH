import { useEffect, useRef, useState } from 'react';
import { useNegocio } from '../contexto/NegocioContext';

// La consulta inicial sigue siendo responsable de la caché. Al cambiar la primera
// página (búsqueda, recarga, cuenta o mutación), se descartan las páginas anteriores.
export function usePaginacion(consulta, filtros, listar) {
  const { revisarErrorSesion } = useNegocio();
  const base = consulta.datos;
  const [extra, setExtra] = useState(null);
  const solicitud = useRef(null);
  useEffect(() => () => { solicitud.current = null; }, [base]);
  const actual = extra?.base === base ? extra : null;
  const datos = actual?.datos ?? base?.datos ?? [];
  const total = actual?.total ?? base?.paginacion?.total ?? 0;
  const pagina = actual?.pagina ?? 1;
  const cargando = Boolean(actual?.cargando || consulta.actualizando);
  const hayMas = datos.length < total && !actual?.fin;
  const cargar = async () => {
    if (!hayMas || cargando || solicitud.current) return;
    const intento = {};
    solicitud.current = intento;
    const estado = { base, datos, total, pagina };
    setExtra({ ...estado, cargando: true });
    try {
      const resultado = await listar({ ...filtros, pagina: pagina + 1 });
      if (solicitud.current !== intento) return;
      const unicos = new Map(datos.map((fila) => [fila.id, fila]));
      for (const fila of resultado.datos) unicos.set(fila.id, fila);
      setExtra({ base, pagina: pagina + 1, datos: Array.from(unicos.values()),
        total: resultado.paginacion.total, fin: !resultado.datos.length });
    } catch (error) {
      if (solicitud.current !== intento) return;
      revisarErrorSesion(error);
      setExtra({ ...estado, error: error.message || 'No se pudo cargar la página.' });
    } finally {
      if (solicitud.current === intento) solicitud.current = null;
    }
  };
  return { datos, total, hayMas, cargar, cargando, error: actual?.error };
}
