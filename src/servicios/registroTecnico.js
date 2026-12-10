import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE = '@dulce_juliano/diagnostico-anonimo';
const MAXIMO = 100;
let cola = Promise.resolve();
const servicios = new Set(['negocio', 'feriados']);
const categorias = new Set(['red', 'timeout', 'http', 'respuesta', 'recuperacion']);

/** Lista permitida: nunca recibe ni guarda errores originales, URL, IDs, usuarios o cuerpos. */
export function registrarEventoTecnico(datos) {
  const evento = {
    fecha: new Date().toISOString(),
    servicio: servicios.has(datos.servicio) ? datos.servicio : 'negocio',
    categoria: categorias.has(datos.categoria) ? datos.categoria : 'respuesta',
    estadoHttp: Number.isInteger(datos.estadoHttp) && datos.estadoHttp >= 100 && datos.estadoHttp <= 599
      ? datos.estadoHttp : 0,
  };
  // Cadena JSON de esquema fijo: también puede capturarse desde la consola de desarrollo.
  if (__DEV__) console.info('[diagnostico-anonimo]', JSON.stringify(evento));
  cola = cola.then(async () => {
    let anteriores = [];
    try { anteriores = JSON.parse(await AsyncStorage.getItem(CLAVE) || '[]'); } catch { /* Registro nuevo. */ }
    await AsyncStorage.setItem(CLAVE, JSON.stringify([...(Array.isArray(anteriores) ? anteriores : []), evento].slice(-MAXIMO)));
  }).catch(() => { /* Un fallo del registro no debe bloquear la consulta ni causar otro error. */ });
  return cola;
}

export async function leerRegistroTecnico() {
  await cola;
  try { return JSON.parse(await AsyncStorage.getItem(CLAVE) || '[]'); } catch { return []; }
}

export async function borrarRegistroTecnico() {
  cola = cola.then(() => AsyncStorage.removeItem(CLAVE)).catch(() => {});
  await cola;
}
