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
