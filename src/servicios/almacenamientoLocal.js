import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_SESION = '@dulce_juliano/sesion';
const CLAVE_SOLICITUDES = '@dulce_juliano/solicitudes';

export async function retirarSesionAntigua() {
  const antigua = await AsyncStorage.getItem(CLAVE_SESION);
  if (antigua !== null) await AsyncStorage.removeItem(CLAVE_SESION);
  // Solo elimina la sesión anterior; conserva las solicitudes guardadas.
  return antigua !== null;
}

export async function guardarSolicitudes(solicitudes) {
  await AsyncStorage.setItem(CLAVE_SOLICITUDES, JSON.stringify(solicitudes));
}

export async function obtenerSolicitudes() {
  const guardadas = await AsyncStorage.getItem(CLAVE_SOLICITUDES);
  if (!guardadas) return [];

  const datos = JSON.parse(guardadas);
  return Array.isArray(datos) ? datos : [];
}

// -- Caché de consultas para ver la última información sin conexión ---------------------------
// Cada consulta se guarda en su propia entrada (AsyncStorage limita el tamaño de cada una en
// Android) y un índice recuerda cuándo se guardó cada una para conservar solo las más recientes.
// Contiene nombres y teléfonos de clientes: se borra al cerrar sesión o cuando la sesión vence.

const PREFIJO_CACHE = '@dulce_juliano/cache/';
const CLAVE_INDICE_CACHE = '@dulce_juliano/cache-indice';
export const MAXIMO_CONSULTAS_EN_CACHE = 12;

// Las escrituras del índice se hacen en fila para que dos consultas simultáneas no se pisen.
let cola = Promise.resolve();
/** @param {() => Promise<void>} tarea */
function enFila(tarea) {
  const siguiente = cola.then(tarea, tarea);
  cola = siguiente.catch(() => {});
  return siguiente;
}

async function leerIndice() {
  try {
    const indice = JSON.parse((await AsyncStorage.getItem(CLAVE_INDICE_CACHE)) ?? '{}');
    return indice && typeof indice === 'object' && !Array.isArray(indice) ? indice : {};
  } catch {
    return {};
  }
}

/**
 * Guarda la última respuesta de una consulta. Nunca lanza: si falla, la app sigue sin caché.
 * @param {string} clave
 * @param {unknown} datos
 * @param {Date} [ahora]
 */
export function guardarEnCache(clave, datos, ahora = new Date()) {
  return enFila(async () => {
    const guardadoEn = ahora.toISOString();
    await AsyncStorage.setItem(PREFIJO_CACHE + clave, JSON.stringify({ datos, guardadoEn }));
    const indice = { ...(await leerIndice()), [clave]: guardadoEn };
    const antiguas = Object.keys(indice)
      .sort((a, b) => indice[b].localeCompare(indice[a]))
      .slice(MAXIMO_CONSULTAS_EN_CACHE);
    for (const vieja of antiguas) delete indice[vieja];
    if (antiguas.length) await AsyncStorage.multiRemove(antiguas.map((vieja) => PREFIJO_CACHE + vieja));
    await AsyncStorage.setItem(CLAVE_INDICE_CACHE, JSON.stringify(indice));
  }).catch((error) => {
    console.warn('No se pudo guardar la consulta para usarla sin conexión:', error);
  });
}

/**
 * @param {string} clave
 * @returns {Promise<{ datos: unknown, guardadoEn: string } | null>}
 */
export async function leerDeCache(clave) {
  try {
    const guardado = JSON.parse((await AsyncStorage.getItem(PREFIJO_CACHE + clave)) ?? 'null');
    return guardado && typeof guardado.guardadoEn === 'string' && 'datos' in guardado ? guardado : null;
  } catch {
    return null;
  }
}

/** Borra todas las consultas guardadas. Nunca lanza. */
export function limpiarCache() {
  return enFila(async () => {
    const claves = (await AsyncStorage.getAllKeys()).filter((clave) => clave.startsWith(PREFIJO_CACHE));
    await AsyncStorage.multiRemove([...claves, CLAVE_INDICE_CACHE]);
  }).catch((error) => {
    console.warn('No se pudo borrar la información guardada sin conexión:', error);
  });
}
