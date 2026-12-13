import AsyncStorage from '@react-native-async-storage/async-storage';
import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import { Alert, Platform } from 'react-native';
import { API_URL } from '../config/api';

const enCurso = new Set();

function confirmarCambio() {
  const mensaje = 'Hay un envío anterior sin confirmar. Revisa el historial antes de enviar datos distintos. ¿Ya comprobaste que es una operación nueva?';
  if (Platform.OS === 'web') return Promise.resolve(Boolean(globalThis.confirm?.(mensaje)));
  return new Promise((resolver) => Alert.alert('Envío pendiente', mensaje, [
    { text: 'Volver', style: 'cancel', onPress: () => resolver(false) },
    { text: 'Sí, es nueva', onPress: () => resolver(true) },
  ], { cancelable: false }));
}

// Solo se persisten una huella y una clave aleatoria. Un reinicio no pierde la intención de pago.
export async function enviarUnaVez(cuenta, ruta, cuerpo, enviar) {
  const indice = `@dulce_juliano/envio/${API_URL}/${cuenta}${ruta}`;
  if (enCurso.has(indice)) throw new Error('Espera a que termine el envío.');
  enCurso.add(indice);
  try {
    const huella = await digestStringAsync(CryptoDigestAlgorithm.SHA256, JSON.stringify(cuerpo));
    const anterior = JSON.parse(await AsyncStorage.getItem(indice) || 'null');
    if (anterior && anterior.huella !== huella && !await confirmarCambio()) {
      throw new Error('Comprueba el historial antes de continuar.');
    }
    const clave = anterior?.huella === huella ? anterior.clave : randomUUID();
    await AsyncStorage.setItem(indice, JSON.stringify({ huella, clave }));
    let resultado;
    try {
      resultado = await enviar(clave);
    } catch (error) {
      // Un timeout, un 5xx o un JSON ilegible dejan el resultado sin confirmar.
      if ([400, 403, 404, 409, 413, 415].includes(error.status)) await AsyncStorage.removeItem(indice);
      throw error;
    }
    await AsyncStorage.removeItem(indice);
    return resultado;
  } finally {
    enCurso.delete(indice);
  }
}
