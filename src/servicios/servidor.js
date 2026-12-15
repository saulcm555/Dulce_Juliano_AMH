import AsyncStorage from '@react-native-async-storage/async-storage';
import { usarServidor } from '../config/api';

const CLAVE = '@dulce_juliano/servidor';
const FORMATO = 'Escribe la IP del equipo o la dirección que aparece en «Red local».';
const SIN_CONEXION = 'No pudimos conectar. Comprueba la dirección, la red y que el servidor esté encendido.';

function esRedPrivada(host) {
  if (host.endsWith('.local')) return true;
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false;
  const [a, b] = host.split('.').map(Number);
  return a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/** La IP sola usa el puerto habitual del proyecto. Una URL explícita conserva su puerto. */
export function normalizarServidor(entrada) {
  const texto = entrada.trim();
  if (!texto || texto.length > 320 || /[\s@?#\\]/.test(texto)) throw new Error(FORMATO);
  const explicita = /^https?:\/\//i.test(texto);
  const origen = texto.replace(/^https?:\/\//i, '').replace(/\/(health|docs|openapi\.json)?\/?$/, '');
  if (!origen || origen.includes('/') || origen.endsWith(':')) throw new Error(FORMATO);
  let url;
  try {
    url = new URL(explicita ? texto : `http://${origen}`);
  } catch {
    throw new Error(FORMATO);
  }
  const host = url.hostname;
  if (!host || host === 'localhost' || host === '[::1]' || /^127\.|^0\./.test(host) || url.port === '0') {
    throw new Error('Usa la dirección de «Red local» de la computadora, no localhost.');
  }
  const local = esRedPrivada(host);
  if (!explicita) {
    if (!local) throw new Error('Para un servidor de Internet escribe la URL completa con https://');
    return `http://${host}:${origen.split(':')[1] || '3000'}`;
  }
  if (url.protocol === 'http:' && !local) throw new Error('Usa HTTPS para conectarte fuera de la red privada.');
  return url.origin;
}

export async function restaurarServidor() {
  const valor = await AsyncStorage.getItem(CLAVE);
  let direccion = '';
  if (valor) {
    try { direccion = normalizarServidor(valor); }
    catch { await AsyncStorage.removeItem(CLAVE); }
  }
  usarServidor(direccion);
  return direccion;
}

/** Verifica el destino sin enviar credenciales. Un fallo conserva la configuración anterior. */
export async function conectarServidor(entrada) {
  const direccion = normalizarServidor(entrada);
  const controller = new AbortController();
  const limite = setTimeout(() => controller.abort(), 9000);
  async function consultar(ruta) {
    const respuesta = await fetch(direccion + ruta, {
      signal: controller.signal, credentials: 'omit', redirect: 'error',
    });
    if (!respuesta.ok || respuesta.redirected) return null;
    return respuesta.json().catch(() => null);
  }
  let estado;
  let contrato;
  try {
    estado = await consultar('/health');
    if (estado?.status === 'ok') contrato = await consultar('/openapi.json');
  } catch {
    throw new Error(SIN_CONEXION);
  } finally {
    clearTimeout(limite);
  }
  if (!contrato?.paths?.['/auth/login']?.post || !contrato.paths['/pedidos']?.get ||
      !contrato.paths['/clientes']?.get || !contrato.paths['/auth/registro']?.post) {
    throw new Error('La dirección no corresponde a la API actual de Dulce Juliano. Verifica el servidor y el puerto.');
  }
  try { await AsyncStorage.setItem(CLAVE, direccion); }
  catch { throw new Error('No se pudo guardar la dirección en el dispositivo. Inténtalo de nuevo.'); }
  usarServidor(direccion);
  return direccion;
}
