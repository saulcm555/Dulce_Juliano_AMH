import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const CANAL_PEDIDOS = 'pedidos';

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
    lightColor: '#722F37',
  });
}

export async function solicitarPermisos() {
  if (Platform.OS === 'web') return false;

  const { status: estadoActual } = await Notifications.getPermissionsAsync();
  if (estadoActual === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/** @param {() => Promise<{ status: number }>} guardarEnServidor */
export async function guardarPedidoConNotificacion(guardarEnServidor) {
  const respuesta = await guardarEnServidor();
  const estado = respuesta?.status;

  if (!Number.isInteger(estado) || estado < 200 || estado > 299) {
    throw new Error('El servidor no confirmó el guardado del pedido.');
  }

  if (Platform.OS === 'web') {
    return { respuesta, notificacion: 'no-disponible' };
  }

  try {
    await configurarCanalAndroid();

    if (!await solicitarPermisos()) {
      return { respuesta, notificacion: 'sin-permiso' };
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Encargo guardado',
        body: 'El nuevo encargo se guardó correctamente.',
        sound: 'default',
      },
      trigger: Platform.OS === 'android' ? { channelId: CANAL_PEDIDOS } : null,
    });

    return { respuesta, notificacion: 'enviada' };
  } catch (error) {
    console.warn('El pedido se guardó, pero no se pudo mostrar la notificación:', error);
    return { respuesta, notificacion: 'error' };
  }
}
