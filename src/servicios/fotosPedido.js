import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { API_URL } from '../config/api';

/**
 * Las fotos de un pedido exigen el token. Con `<Image source={{ uri, headers }}>` la foto no cargaba
 * en Android (Expo Go, SDK 58) aunque la API la entrega bien con el token, así que se descarga
 * primero con el token a la caché del teléfono y se muestra desde ese archivo local.
 *
 * El nombre del archivo lleva la fecha de actualización del pedido: si la foto cambia, se descarga
 * otra; si no, se reutiliza sin volver a pedirla. La carpeta se borra al cerrar sesión porque el
 * comprobante de pago puede tener datos del cliente.
 */

let generacion = 0;
const CARPETA = 'fotos-pedidos';

/** @typedef {import('../entidades/pedido').Pedido} Pedido */
/** @typedef {import('../entidades/pedido').TipoImagen} TipoImagen */

/** "2026-12-08T03:39:11.992Z" → "20261208T033911992Z", seguro para un nombre de archivo. */
const versionSegura = (/** @type {string | undefined} */ fecha) => (fecha ?? 'sin-fecha').replace(/[^0-9A-Za-z]/g, '');

function carpeta() {
  const directorio = new Directory(Paths.cache, CARPETA);
  directorio.create({ intermediates: true, idempotent: true });
  return directorio;
}

/**
 * Devuelve una URI local con la foto lista para `<Image>`, o null si el pedido no tiene esa foto.
 * Lanza un error si no se pudo descargar (sin red, sesión vencida, foto borrada).
 * @param {Pick<Pedido, 'id' | 'imagenes' | 'actualizadoEn'>} pedido
 * @param {TipoImagen} tipo
 * @param {string} token
 * @param {number} [cuenta]
 * @returns {Promise<string | null>}
 */
export async function obtenerFotoLocal(pedido, tipo, token, cuenta = 0) {
  const actual = generacion;
  const ruta = pedido.imagenes?.[tipo];
  if (!ruta) return null;
  const url = `${API_URL}${ruta}`;
  const headers = { Authorization: `Bearer ${token}` };

  if (Platform.OS === 'web') {
    // En el navegador no hay sistema de archivos: se descarga como Blob y se muestra con una URL local.
    const respuesta = await fetch(url, { headers });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    return URL.createObjectURL(await respuesta.blob());
  }

  const destino = new File(carpeta(), `${cuenta ? cuenta + '-' : ''}pedido-${pedido.id}-${tipo}-${versionSegura(pedido.actualizadoEn)}`);
  if (destino.exists) return destino.uri;
  const descargado = await File.downloadFileAsync(url, destino, { headers, idempotent: true });
  if (actual !== generacion) {
    if (descargado.exists) descargado.delete();
    return null;
  }
  return descargado.uri;
}

export function limpiarFotosDescargadas() {
  generacion += 1;
  if (Platform.OS === 'web') return;
  const directorio = new Directory(Paths.cache, CARPETA);
  if (directorio.exists) directorio.delete();
}
