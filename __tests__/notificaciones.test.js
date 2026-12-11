import { beforeEach, afterEach, expect, jest, test } from '@jest/globals';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planificarEntregas } from '../src/utils/recordatorios';
import { sincronizarRecordatorios, cancelarRecordatorios, activarAvisosDispositivo } from '../src/servicios/notificaciones';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { MAX: 5 }, SchedulableTriggerInputTypes: { DATE: 'date' },
  getPermissionsAsync: jest.fn(), requestPermissionsAsync: jest.fn(), requestExactAlarmPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(), setNotificationHandler: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(), scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(), getPresentedNotificationsAsync: jest.fn(), dismissNotificationAsync: jest.fn(),
}));
const ahora = Date.parse('2027-01-10T12:00:00-05:00');
const pedido = (cambios = {}) => ({ id: 1, codigo: 'DJ-1001', estado: 'pendiente', fechaEntrega: '2027-01-10T15:00:00-05:00', ...cambios });
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(ahora);
  jest.replaceProperty(Platform, 'OS', 'android');
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, status: 'granted' });
  Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([]);
  Notifications.getPresentedNotificationsAsync.mockResolvedValue([]);
  Notifications.scheduleNotificationAsync.mockResolvedValue('id');
  Notifications.dismissNotificationAsync.mockResolvedValue();
});
afterEach(() => jest.restoreAllMocks());

test('programa una hora antes y a la entrega, respetando el offset de la fecha', () => {
  const plan = planificarEntregas([pedido()], ahora);
  expect(plan.map((p) => p.fecha)).toEqual([Date.parse('2027-01-10T14:00:00-05:00'), Date.parse('2027-01-10T15:00:00-05:00')]);
});
test('descarta fechas inválidas, entregados y cancelados y nunca dispara inmediatamente', () => {
  const plan = planificarEntregas([pedido({ fechaEntrega: 'no' }), pedido({ estado: 'entregado' }), pedido({ estado: 'cancelado' }), pedido({ fechaEntrega: new Date(ahora).toISOString() })], ahora);
  expect(plan).toEqual([]);
});
test('si falta menos de una hora solo programa la entrega y no un aviso por registrar', () => {
  expect(planificarEntregas([pedido({ fechaEntrega: new Date(ahora + 1800000).toISOString() })], ahora).map((p) => p.minutos)).toEqual([0]);
});
test('limita la cola nativa a las 30 entregas más cercanas', () => {
  const pedidos = Array.from({ length: 100 }, (_, id) => pedido({ id }));
  expect(planificarEntregas(pedidos, ahora)).toHaveLength(60);
});
test('crea avisos con fecha futura, canal y enlace al pedido', async () => {
  await expect(sincronizarRecordatorios([pedido()])).resolves.toMatchObject({ cantidad: 2 });
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
    content: expect.objectContaining({ data: { pedidoId: 1, tipo: 'entrega' } }),
    trigger: { type: 'date', date: new Date('2027-01-10T14:00:00-05:00'), channelId: 'pedidos' },
  }));
});
test('reconciliar no duplica recordatorios existentes', async () => {
  Notifications.getAllScheduledNotificationsAsync.mockResolvedValue(planificarEntregas([pedido()], ahora));
  await sincronizarRecordatorios([pedido()]);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});
test('cancela avisos obsoletos al reprogramar o cerrar y respeta otras notificaciones', async () => {
  Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([{ identifier: 'entrega:vieja' }, { identifier: 'otra' }]);
  await sincronizarRecordatorios([pedido({ estado: 'entregado' })]);
  expect(Notifications.cancelScheduledNotificationAsync.mock.calls).toEqual([['entrega:vieja']]);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});
test('retira avisos ya mostrados cuando el pedido deja de estar activo', async () => {
  Notifications.getPresentedNotificationsAsync.mockResolvedValue([{ request: { identifier: 'mostrada', content: { data: { tipo: 'entrega', pedidoId: 1 } } } }]);
  await sincronizarRecordatorios([]);
  expect(Notifications.dismissNotificationAsync).toHaveBeenCalledWith('mostrada');
});
test('sin permiso cancela lo programado sin pedir permiso repetidamente', async () => {
  Notifications.getPermissionsAsync.mockResolvedValue({ status: 'denied' });
  Notifications.getAllScheduledNotificationsAsync.mockResolvedValue([{ identifier: 'entrega:vieja' }]);
  await sincronizarRecordatorios([pedido()]);
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('entrega:vieja');
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
});
test('al pausar o cerrar sesión cancela todos los avisos propios', async () => {
  Notifications.getAllScheduledNotificationsAsync.mockResolvedValue(planificarEntregas([pedido()], ahora));
  await cancelarRecordatorios();
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});
test('web conserva el panel sin tocar APIs nativas', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  expect(await sincronizarRecordatorios([pedido()])).toEqual({ cantidad: 0, permiso: null });
  expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
});
test('iOS programa la fecha sin canal Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await sincronizarRecordatorios([pedido()]);
  expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
  expect(Notifications.scheduleNotificationAsync.mock.calls[0][0].trigger).toEqual({ type: 'date', date: new Date('2027-01-10T14:00:00-05:00') });
});

test('Android programa por el canal predeterminado si Expo Go rechaza crear el canal', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  Notifications.setNotificationChannelAsync.mockRejectedValueOnce(new Error('Canal no disponible'));
  await expect(sincronizarRecordatorios([pedido()])).resolves.toMatchObject({ cantidad: 2 });
  expect(Notifications.scheduleNotificationAsync.mock.calls[0][0].trigger).toEqual({ type: 'date', date: new Date('2027-01-10T14:00:00-05:00') });
});

test('un error al leer avisos presentados no invalida los recordatorios programados', async () => {
  Notifications.getPresentedNotificationsAsync.mockRejectedValueOnce(new Error('No disponible'));
  await expect(sincronizarRecordatorios([pedido()])).resolves.toMatchObject({ cantidad: 2 });
});

test('activar pide el acceso de alarmas exactas después del permiso de notificaciones', async () => {
  Notifications.requestExactAlarmPermissionsAsync.mockResolvedValue({ granted: true });
  expect(await activarAvisosDispositivo()).toBe(true);
  expect(Notifications.requestExactAlarmPermissionsAsync).toHaveBeenCalled();
});
test('un permiso de alarmas exactas no disponible no bloquea los avisos permitidos', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  Notifications.requestExactAlarmPermissionsAsync.mockRejectedValueOnce(new Error('API no disponible en el anfitrión'));
  await expect(activarAvisosDispositivo()).resolves.toBe(true);
});
