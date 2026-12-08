import * as ImagePicker from 'expo-image-picker';

const OPCIONES_IMAGEN = {
  mediaTypes: /** @type {ImagePicker.MediaType[]} */ (['images']),
  allowsEditing: false,
  quality: 1,
};

/** Error con un mensaje listo para mostrar (permiso negado o fallo del selector). */
export class ErrorSeleccionImagen extends Error {}

/**
 * Abre la cámara o el selector de fotos y devuelve la imagen elegida, o null si se canceló.
 * El selector de fotos del sistema no necesita permiso de galería; la cámara sí.
 * @param {'camara' | 'galeria'} origen
 * @returns {Promise<ImagePicker.ImagePickerAsset | null>}
 */
export async function elegirImagen(origen) {
  if (origen === 'camara') {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      throw new ErrorSeleccionImagen(permiso.canAskAgain
        ? 'Permite el acceso a la cámara para tomar una foto, o usa la galería.'
        : 'El acceso a la cámara está bloqueado. Actívalo en los ajustes del teléfono para esta app o usa la galería.');
    }
  }
  let resultado;
  try {
    resultado = origen === 'camara'
      ? await ImagePicker.launchCameraAsync(OPCIONES_IMAGEN)
      : await ImagePicker.launchImageLibraryAsync(OPCIONES_IMAGEN);
  } catch {
    throw new ErrorSeleccionImagen(origen === 'camara'
      ? 'No se pudo abrir la cámara. Inténtalo de nuevo o usa la galería.'
      : 'No se pudo abrir la galería. Inténtalo de nuevo.');
  }
  return !resultado.canceled && resultado.assets?.[0]?.uri ? resultado.assets[0] : null;
}
