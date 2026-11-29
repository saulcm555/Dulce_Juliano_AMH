import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { guardarSolicitudes, obtenerSolicitudes } from '../servicios/almacenamientoLocal';

/** @typedef {import('../entidades/solicitud').Solicitud} Solicitud */
/** @typedef {import('../entidades/solicitud').DatosSolicitud} DatosSolicitud */

/**
 * @typedef {Object} ValorSolicitudes
 * @property {Solicitud[]} solicitudes
 * @property {number} total
 * @property {boolean} cargando - true mientras se leen las solicitudes guardadas
 * @property {string | null} errorAlmacenamiento - mensaje si falló leer o guardar en el dispositivo
 * @property {(datos: DatosSolicitud) => Solicitud} agregarSolicitud
 * @property {(id: string) => void} eliminarSolicitud
 */

const SolicitudesContext = createContext(/** @type {ValorSolicitudes | null} */ (null));

let secuenciaIds = 0;

function generarId() {
  secuenciaIds += 1;
  return `SOL-${Date.now()}-${secuenciaIds}`;
}

/**
 * Devuelve el mensaje del primer error encontrado, o null si los datos son válidos.
 * @param {Partial<DatosSolicitud>} datos
 */
export function validarDatosSolicitud({ cliente, descripcion }) {
  if (!cliente?.trim()) return 'Ingresa el nombre del cliente.';
  if (!descripcion?.trim()) return 'Describe la solicitud.';
  return null;
}

/** @param {{ children: import('react').ReactNode }} props */
export function SolicitudesProvider({ children }) {
  const [solicitudes, setSolicitudes] = useState(/** @type {Solicitud[]} */ ([]));
  const [cargando, setCargando] = useState(true);
  // Solo se guarda si la lectura inicial salió bien; así un fallo nunca borra lo guardado.
  const [persistenciaActiva, setPersistenciaActiva] = useState(false);
  const [errorAlmacenamiento, setErrorAlmacenamiento] = useState(/** @type {string | null} */ (null));

  useEffect(() => {
    let activo = true;

    obtenerSolicitudes()
      .then((guardadas) => {
        if (!activo) return;
        // Conserva lo registrado mientras se leía el almacenamiento.
        setSolicitudes((actuales) => [...actuales, ...guardadas]);
        setPersistenciaActiva(true);
      })
      .catch((error) => {
        console.error('No se pudieron leer las solicitudes guardadas:', error);
        if (activo) {
          setErrorAlmacenamiento(
            'No se pudieron recuperar las solicitudes guardadas. Los cambios no se guardarán.'
          );
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!persistenciaActiva) return;

    guardarSolicitudes(solicitudes)
      .then(() => setErrorAlmacenamiento(null))
      .catch((error) => {
        console.error('No se pudieron guardar las solicitudes:', error);
        setErrorAlmacenamiento('No se pudieron guardar las solicitudes en el dispositivo.');
      });
  }, [solicitudes, persistenciaActiva]);

  const agregarSolicitud = useCallback((/** @type {DatosSolicitud} */ datos) => {
    const error = validarDatosSolicitud(datos);
    if (error) throw new Error(error);

    const nueva = {
      id: generarId(),
      cliente: datos.cliente.trim(),
      descripcion: datos.descripcion.trim(),
      creadaEn: new Date().toISOString(),
    };
    setSolicitudes((actuales) => [nueva, ...actuales]);
    return nueva;
  }, []);

  const eliminarSolicitud = useCallback((/** @type {string} */ id) => {
    setSolicitudes((actuales) => actuales.filter((solicitud) => solicitud.id !== id));
  }, []);

  const valor = useMemo(
    () => ({
      solicitudes,
      total: solicitudes.length,
      cargando,
      errorAlmacenamiento,
      agregarSolicitud,
      eliminarSolicitud,
    }),
    [solicitudes, cargando, errorAlmacenamiento, agregarSolicitud, eliminarSolicitud]
  );

  return <SolicitudesContext.Provider value={valor}>{children}</SolicitudesContext.Provider>;
}

export function useSolicitudes() {
  const contexto = useContext(SolicitudesContext);
  if (!contexto) {
    throw new Error('useSolicitudes debe usarse dentro de SolicitudesProvider.');
  }
  return contexto;
}
