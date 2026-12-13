import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Las fotos del teléfono suelen pesar de 3 a 12 MB: superan el límite de la API (5 MB) o tardan
 * demasiado en subir por Wi-Fi. Antes de enviarlas se reducen a un lado mayor de 1600 px en JPEG,
 * lo que deja la referencia del pastel y el comprobante legibles con unos cientos de KB.
 */
export const LADO_MAXIMO = 1600;
export const COMPRESION = 0.7;

/**
 * Tamaño al que se reduce la imagen, conservando la proporción, o null si ya es pequeña
 * o si el sistema no informó sus medidas (llegan como 0).
 * @param {number} ancho
 * @param {number} alto
 * @param {number} [maximo]
 * @returns {{ width: number } | { height: number } | null}
 */
export function medidasReducidas(ancho, alto, maximo = LADO_MAXIMO) {
  if (!ancho || !alto || Math.max(ancho, alto) <= maximo) return null;
  return ancho >= alto ? { width: maximo } : { height: maximo };
}

/**
 * Devuelve una copia reducida y comprimida en JPEG lista para subir. Si no se puede procesar,
 * devuelve la imagen original: la API la aceptará o responderá con un error claro (413/415).
 * @param {{ uri: string, width?: number, height?: number, mimeType?: string | null, fileName?: string | null }} imagen
 * @returns {Promise<{ uri: string, mimeType?: string | null, fileName?: string | null }>}
 */
export async function prepararImagen(imagen) {
  try {
    let contexto = ImageManipulator.manipulate(imagen.uri);
    const medidas = medidasReducidas(imagen.width ?? 0, imagen.height ?? 0);
    if (medidas) contexto = contexto.resize(medidas);
    const procesada = await contexto.renderAsync();
    const guardada = await procesada.saveAsync({ format: SaveFormat.JPEG, compress: COMPRESION });
    return { uri: guardada.uri, mimeType: 'image/jpeg', fileName: null };
  } catch (error) {
    console.warn('No se pudo reducir la imagen; se subirá la original:', error);
    return imagen;
  }
}
