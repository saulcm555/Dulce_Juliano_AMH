import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { colores } from '../tema';

const CANAL_PEDIDOS = 'pedidos';

/**
 * Expo Go para Android no admite notificaciones push desde el SDK 53: ahí no se puede obtener un
 * token. Los avisos locales sí funcionan.
 */
export function pushNoDisponibleEnExpoGo() {
  return Platform.OS === 'android' && isRunningInExpoGo();
}

export function configurarPresentacionNotificaciones() {
  if (Platform.OS === 'web') return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function configurarCanalAndroid() {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(CANAL_PEDIDOS, {
    name: 'Pedidos',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: colores.acento,
  });
}

export async function solicitarPermisos() {
  if (Platform.OS === 'web') return false;

  const { status: estadoActual } = await Notifications.getPermissionsAsync();
  if (estadoActual === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Crea el canal "pedidos" en Android y devuelve su id, o null para usar el canal predeterminado.
 * En Expo Go (SDK 58, Android) crear el canal falla dentro de Expo Go con un NullPointerException
 * en `ExpoNotificationChannelManager.setNotificationChannelAsync`; no depende de las opciones que
 * enviamos. Para no perder el aviso, si falla se notifica por el canal predeterminado. En un build
 * propio (APK) el canal se crea normalmente.
 */
async function prepararCanalPedidos() {
  if (Platform.OS !== 'android') return null;
  try {
    await configurarCanalAndroid();
    return CANAL_PEDIDOS;
  } catch (error) {
    console.warn('No se pudo crear el canal de notificaciones "pedidos"; se usará el predeterminado:', error?.message ?? error);
    return null;
  }
}

/**
 * Muestra un aviso en este teléfono, pidiendo permiso si hace falta.
 * @param {{ titulo: string, cuerpo: string }} aviso
 * @returns {Promise<'enviada' | 'sin-permiso' | 'no-disponible'>}
 */
export async function mostrarAviso({ titulo, cuerpo }) {
  if (Platform.OS === 'web') return 'no-disponible';

  const canal = await prepararCanalPedidos();
  if (!await solicitarPermisos()) return 'sin-permiso';

  await Notifications.scheduleNotificationAsync({
    content: { title: titulo, body: cuerpo, sound: 'default' },
    trigger: canal ? { channelId: canal } : null,
  });
  return 'enviada';
}

/**
 * @template {{ status: number, pedido?: { codigo: string } }} R
 * @param {() => Promise<R>} guardarEnServidor
 */
export async function guardarPedidoConNotificacion(guardarEnServidor) {
  const respuesta = await guardarEnServidor();
  const estado = respuesta?.status;

  if (!Number.isInteger(estado) || estado < 200 || estado > 299) {
    throw new Error('El servidor no confirmó el guardado del pedido.');
  }

  try {
    const codigo = respuesta?.pedido?.codigo;
    const notificacion = await mostrarAviso({
      titulo: 'Encargo guardado',
      cuerpo: codigo ? `El pedido ${codigo} se guardó correctamente.` : 'El nuevo encargo se guardó correctamente.',
    });
    return { respuesta, notificacion };
  } catch (error) {
    console.warn('El pedido se guardó, pero no se pudo mostrar la notificación:', error);
    return { respuesta, notificacion: 'error' };
  }
}
