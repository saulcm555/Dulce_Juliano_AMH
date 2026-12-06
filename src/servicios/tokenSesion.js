import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CLAVE_TOKEN = 'dulce_juliano_access_token';
let tokenWeb = null;

export async function obtenerToken() {
  return Platform.OS === 'web' ? tokenWeb : SecureStore.getItemAsync(CLAVE_TOKEN);
}

export async function guardarToken(token) {
  if (Platform.OS === 'web') tokenWeb = token;
  else await SecureStore.setItemAsync(CLAVE_TOKEN, token);
}

export async function eliminarToken() {
  if (Platform.OS === 'web') tokenWeb = null;
  else await SecureStore.deleteItemAsync(CLAVE_TOKEN);
}
