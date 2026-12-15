import Constants from 'expo-constants';
import { Platform } from 'react-native';

const URL_POR_DEFECTO = 'http://localhost:3000';
const URL_EMULADOR_ANDROID = 'http://10.0.2.2:3000';
const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '[::1]']);
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/**
 * IP del PC que sirve Metro en desarrollo (por ejemplo "192.168.1.10").
 * Solo existe con `expo start`; en un build de producción es null.
 * @param {string | undefined} hostUri - Formato "IP:puerto".
 */
export function ipDelServidorExpo(hostUri) {
  const host = hostUri?.split(':')[0];
  return host && IPV4.test(host) && !host.startsWith('127.') ? host : null;
}

/**
 * En un teléfono, "localhost" es el propio teléfono. Si la URL configurada apunta a
 * localhost y la app corre en un dispositivo, se usa la IP del PC donde corre Expo,
 * que es el mismo PC del backend. En web se respeta la URL tal cual.
 * @param {{ configurada?: string, plataforma: string, ipExpo: string | null }} opciones
 */
export function resolverUrlApi({ configurada, plataforma, ipExpo }) {
  const base = configurada?.trim()
    || (plataforma === 'android' && !ipExpo ? URL_EMULADOR_ANDROID : URL_POR_DEFECTO);
  let url;
  try {
    url = new URL(base);
  } catch {
    return base.replace(/\/+$/, ''); // URL mal escrita: se usa tal cual y el login mostrará el error de conexión.
  }
  if (plataforma !== 'web' && ipExpo && HOSTS_LOCALES.has(url.hostname)) url.hostname = ipExpo;
  return url.toString().replace(/\/+$/, '');
}

// En el APK de prácticas no hay destino predeterminado, ni siquiera al instalar
// sobre una versión anterior. Los servicios leen el valor al iniciar cada petición.
export const SERVIDOR_CONFIGURABLE = process.env.EXPO_PUBLIC_SERVIDOR_CONFIGURABLE === '1';
export let API_URL = SERVIDOR_CONFIGURABLE ? '' : resolverUrlApi({
  configurada: process.env.EXPO_PUBLIC_API_URL,
  plataforma: Platform.OS,
  ipExpo: ipDelServidorExpo(Constants.expoConfig?.hostUri),
});

/** @param {string} direccion */
export function usarServidor(direccion) {
  if (!SERVIDOR_CONFIGURABLE) throw new Error('Esta versión usa un servidor fijo.');
  API_URL = direccion;
}
