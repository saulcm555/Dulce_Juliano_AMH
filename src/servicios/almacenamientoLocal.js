import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_SESION = '@dulce_juliano/sesion';
const CLAVE_SOLICITUDES = '@dulce_juliano/solicitudes';

export async function guardarSesion(usuario) {
  await AsyncStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
}

export async function obtenerSesion() {
  const sesionGuardada = await AsyncStorage.getItem(CLAVE_SESION);

  return sesionGuardada ? JSON.parse(sesionGuardada) : null;
}

export async function eliminarSesion() {
  await AsyncStorage.removeItem(CLAVE_SESION);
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
