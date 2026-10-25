import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_SESION = '@dulce_juliano/sesion';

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
