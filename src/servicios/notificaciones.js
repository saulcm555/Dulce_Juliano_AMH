import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { isRunningInExpoGo } from 'expo';
import { colores } from '../tema';
import { Platform } from 'react-native';

import { planificarEntregas, PREFIJO_ENTREGA } from '../utils/recordatorios';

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

export async function activarAvisosDispositivo() {
  await prepararCanalPedidos();
  const permitido = await solicitarPermisos();
  if (permitido && Platform.OS === 'android') {
    try { await Notifications.requestExactAlarmPermissionsAsync(); }
    catch (error) { console.warn('Los avisos están permitidos; no se pudo habilitar el horario exacto:', error?.message ?? error); }
  }
  return permitido;
}

// Serializa reconciliaciones y cierre de sesión para no dejar avisos huérfanos.
/** @type {Promise<unknown>} */
let cola = Promise.resolve();
/** @template T @param {() => Promise<T>} tarea @returns {Promise<T>} */
function enFila(tarea) {
  const siguiente = cola.then(tarea, tarea);
  cola = siguiente.catch(() => {});
  return siguiente;
}

export function sincronizarRecordatorios(pedidos, habilitados = true, borradas = {}) {
  return enFila(async () => {
    if (Platform.OS === 'web') return { cantidad: 0, permiso: null };
    const canal = await prepararCanalPedidos();
    const permiso = await Notifications.getPermissionsAsync();
    const permitidos = permiso.granted || permiso.status === 'granted';
    const plan = habilitados && permitidos ? planificarEntregas(pedidos) : [];
    const deseados = new Set(plan.map((aviso) => aviso.identifier));
    const existentes = await Notifications.getAllScheduledNotificationsAsync().catch(() => {
      throw new Error('No se pudo consultar los recordatorios del teléfono. Actualiza Expo Go o instala la APK actualizada.');
    });
    for (const aviso of existentes) {
      if (aviso.identifier.startsWith(PREFIJO_ENTREGA) && !deseados.has(aviso.identifier)) {
        await Notifications.cancelScheduledNotificationAsync(aviso.identifier);
      }
    }
    const actuales = new Set(existentes.map((aviso) => aviso.identifier));
    for (const aviso of plan) {
      if (actuales.has(aviso.identifier)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: aviso.identifier,
        content: {
          title: aviso.minutos ? 'Entrega en una hora' : 'Es hora de entregar tu pedido',
          body: `Revisa el pedido ${aviso.pedido.codigo}.`,
          sound: 'default',
          data: { pedidoId: aviso.pedido.id, tipo: 'entrega' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(aviso.fecha),
          ...(canal ? { channelId: canal } : {}),
        },
      }).catch(() => {
        throw new Error('El teléfono no pudo programar el recordatorio. Revisa los permisos en Ajustes.');
      });
    }
    // Quita del centro del sistema los avisos de pedidos que ya se cerraron.
    const activos = new Set(pedidos.filter((p) => !['entregado', 'cancelado'].includes(p.estado)).map((p) => p.id));
    const mostradas = await Notifications.getPresentedNotificationsAsync().catch(() => []);
    for (const aviso of mostradas) {
      if (aviso.request.content.data?.tipo === 'entrega' && (!activos.has(aviso.request.content.data.pedidoId) || borradas[aviso.request.identifier])) {
        await Notifications.dismissNotificationAsync(aviso.request.identifier).catch(() => {});
      }
    }
    return { cantidad: plan.length, permiso };
  });
}

export function cancelarRecordatorios() {
  return enFila(async () => {
    if (Platform.OS === 'web') return;
    for (const aviso of await Notifications.getAllScheduledNotificationsAsync()) {
      if (aviso.identifier.startsWith(PREFIJO_ENTREGA)) {
        await Notifications.cancelScheduledNotificationAsync(aviso.identifier);
      }
    }
    for (const aviso of await Notifications.getPresentedNotificationsAsync().catch(() => [])) {
      if (aviso.request.content.data?.tipo === 'entrega') {
        await Notifications.dismissNotificationAsync(aviso.request.identifier).catch(() => {});
      }
    }
  });
}

export function pushNoDisponibleEnExpoGo() { return Platform.OS === 'android' && isRunningInExpoGo(); }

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
