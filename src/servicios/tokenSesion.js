import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { API_URL, SERVIDOR_CONFIGURABLE } from '../config/api';

const CLAVE_TOKEN = 'dulce_juliano_access_token';
let tokenWeb = null;

export async function obtenerToken() {
  const destino = API_URL;
  const valor = Platform.OS === 'web' ? tokenWeb : await SecureStore.getItemAsync(CLAVE_TOKEN);
  if (!SERVIDOR_CONFIGURABLE || !valor) return valor;
  // Las sesiones de versiones con IP fija no indican quién emitió el token.
  try {
    const sesion = JSON.parse(valor);
    if (destino && destino === API_URL && destino === sesion?.servidor && typeof sesion.token === 'string') {
      return sesion.token;
    }
  } catch { /* Formato anterior. Se pedirá iniciar sesión otra vez. */ }
  return null;
}

export async function guardarToken(token) {
  const valor = SERVIDOR_CONFIGURABLE ? JSON.stringify({ servidor: API_URL, token }) : token;
  if (Platform.OS === 'web') tokenWeb = valor;
  else await SecureStore.setItemAsync(CLAVE_TOKEN, valor);
}

export async function eliminarToken() {
  if (Platform.OS === 'web') tokenWeb = null;
  else await SecureStore.deleteItemAsync(CLAVE_TOKEN);
}
