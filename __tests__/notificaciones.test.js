import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import {
  configurarPresentacionNotificaciones,
  guardarPedidoConNotificacion,
  mostrarAviso,
  solicitarPermisos,
} from '../src/servicios/notificaciones';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { MAX: 5 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  Notifications.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Notifications.requestPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Notifications.setNotificationChannelAsync.mockResolvedValue(null);
  Notifications.scheduleNotificationAsync.mockResolvedValue('notificacion-1');
});

afterEach(() => jest.restoreAllMocks());

describe('confirmación del servidor', () => {
  test.each([200, 201, 204, 299])('notifica una vez después de HTTP %i', async (status) => {
    const respuesta = { status };
    const guardar = jest.fn().mockResolvedValue(respuesta);

    await expect(guardarPedidoConNotificacion(guardar)).resolves.toEqual({
      respuesta,
      notificacion: 'enviada',
    });

    expect(guardar).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: {
        title: 'Encargo guardado',
        body: 'El nuevo encargo se guardó correctamente.',
        sound: 'default',
      },
      trigger: { channelId: 'pedidos' },
    });
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  test.each([
    { status: 199 },
    { status: 300 },
    { status: 400 },
    { status: 500 },
    { status: '201' },
    { status: 200.5 },
    { status: NaN },
    { status: Infinity },
    { status: true },
    { ok: true },
    {},
    null,
    undefined,
  ])('rechaza una respuesta sin confirmación válida: %p', async (respuesta) => {
    await expect(guardarPedidoConNotificacion(async () => respuesta))
      .rejects.toThrow('El servidor no confirmó el guardado');

    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  test('espera la confirmación antes de tocar las API de notificaciones', async () => {
    let confirmar;
    const respuestaPendiente = new Promise((resolve) => { confirmar = resolve; });
    const operacion = guardarPedidoConNotificacion(() => respuestaPendiente);

    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();

    confirmar({ status: 201 });
    await operacion;
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  test('propaga un error de red sin solicitar permisos ni notificar', async () => {
    const error = new Error('Sin conexión');
    const guardar = jest.fn().mockRejectedValue(error);

    await expect(guardarPedidoConNotificacion(guardar)).rejects.toBe(error);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

describe('permisos y plataformas', () => {
  test('crea el canal antes de pedir permisos y notifica si se conceden', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ status: 'undetermined' });

    await guardarPedidoConNotificacion(async () => ({ status: 201 }));

    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('pedidos', {
      name: 'Pedidos',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#8E3B4D',
    });
    expect(Notifications.setNotificationChannelAsync.mock.invocationCallOrder[0])
      .toBeLessThan(Notifications.requestPermissionsAsync.mock.invocationCallOrder[0]);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  test('si Android no puede crear el canal (Expo Go) notifica por el canal predeterminado', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    Notifications.setNotificationChannelAsync.mockRejectedValueOnce(new Error(
      "Call to function 'ExpoNotificationChannelManager.setNotificationChannelAsync' has been rejected."
    ));

    await expect(guardarPedidoConNotificacion(async () => ({ status: 201 })))
      .resolves.toEqual({ respuesta: { status: 201 }, notificacion: 'enviada' });
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ trigger: null }));
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('No se pudo crear el canal'), expect.anything());
  });

  test('el aviso nombra el código del pedido guardado', async () => {
    await guardarPedidoConNotificacion(async () => ({ status: 201, pedido: { codigo: 'DJ-1018' } }));
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.objectContaining({ body: 'El pedido DJ-1018 se guardó correctamente.' }),
      trigger: { channelId: 'pedidos' },
    }));
  });

  test('conserva el guardado cuando se deniegan los permisos', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
    Notifications.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });

    await expect(guardarPedidoConNotificacion(async () => ({ status: 201 })))
      .resolves.toEqual({ respuesta: { status: 201 }, notificacion: 'sin-permiso' });
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  test('en iOS usa entrega inmediata sin crear un canal Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');

    await guardarPedidoConNotificacion(async () => ({ status: 201 }));

    expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: null })
    );
  });

  test('en web guarda sin llamar a ninguna API nativa de notificaciones', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    configurarPresentacionNotificaciones();
    expect(await solicitarPermisos()).toBe(false);

    await expect(guardarPedidoConNotificacion(async () => ({ status: 201 })))
      .resolves.toEqual({ respuesta: { status: 201 }, notificacion: 'no-disponible' });

    for (const metodo of Object.values(Notifications).filter(jest.isMockFunction)) {
      expect(metodo).not.toHaveBeenCalled();
    }
  });

  test('configura banners y sonido en primer plano sin pedir permisos', async () => {
    configurarPresentacionNotificaciones();

    const { handleNotification } = Notifications.setNotificationHandler.mock.calls[0][0];
    await expect(handleNotification()).resolves.toEqual({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    });
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('fallos posteriores al guardado', () => {
  // Un fallo de setNotificationChannelAsync ya no es un error: se usa el canal predeterminado.
  test.each([
    'getPermissionsAsync',
    'scheduleNotificationAsync',
  ])('un fallo de %s no vuelve a guardar ni rechaza el registro', async (metodo) => {
    const error = new Error('Notificaciones no disponibles');
    Notifications[metodo].mockRejectedValue(error);
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const guardar = jest.fn().mockResolvedValue({ status: 201 });

    await expect(guardarPedidoConNotificacion(guardar)).resolves.toEqual({
      respuesta: { status: 201 },
      notificacion: 'error',
    });
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.any(String), error);
  });
});

describe('aviso de prueba', () => {
  const aviso = { titulo: 'Aviso de prueba', cuerpo: 'Hola' };

  test('muestra el título y el cuerpo por el canal de pedidos', async () => {
    await expect(mostrarAviso(aviso)).resolves.toBe('enviada');
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: { title: 'Aviso de prueba', body: 'Hola', sound: 'default' },
      trigger: { channelId: 'pedidos' },
    });
  });

  test('sin permiso no muestra nada', async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
    Notifications.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });
    await expect(mostrarAviso(aviso)).resolves.toBe('sin-permiso');
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  test('en web no toca las notificaciones', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await expect(mostrarAviso(aviso)).resolves.toBe('no-disponible');
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });
});
