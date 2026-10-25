import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, userEvent } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';
import NuevoPedidoModal from '../src/components/NuevoPedidoModal';
import NotificacionesPush from '../src/screens/NotificacionesPush';

jest.mock('@react-native-vector-icons/ionicons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'proyecto-prueba' } } } },
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { MAX: 5 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  Notifications.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
  Notifications.setNotificationChannelAsync.mockResolvedValue(null);
  Notifications.scheduleNotificationAsync.mockResolvedValue('notificacion-1');
  Notifications.getExpoPushTokenAsync.mockResolvedValue({ data: 'ExponentPushToken[prueba]' });
  ImagePicker.launchImageLibraryAsync.mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///pastel.jpg', width: 100, height: 100 }],
  });
});

afterEach(() => jest.restoreAllMocks());

test('el registro simulado conserva sus adjuntos y no programa notificaciones', async () => {
  const vista = await render(<NuevoPedidoModal alCerrar={jest.fn()} />);

  await fireEvent.press(vista.getByLabelText('Elegir de galería: Referencia del pastel'));
  expect(vista.getByLabelText('Vista previa: Referencia del pastel')).toBeTruthy();
  await fireEvent.press(vista.getByRole('button', { name: 'Simular registro' }));

  expect(Alert.alert).toHaveBeenCalledWith(
    'Registro simulado',
    expect.stringContaining('no se ha guardado un pedido'),
    expect.any(Array),
    { cancelable: false }
  );
  expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('un guardado fallido conserva los adjuntos y permite intentarlo nuevamente', async () => {
  const guardar = jest.fn().mockResolvedValue({ status: 500 });
  const vista = await render(<NuevoPedidoModal alCerrar={jest.fn()} alGuardar={guardar} />);
  await fireEvent.press(vista.getByLabelText('Elegir de galería: Referencia del pastel'));

  await fireEvent.press(vista.getByRole('button', { name: 'Guardar pedido' }));

  expect(guardar).toHaveBeenCalledWith({
    referencia: { uri: 'file:///pastel.jpg', width: 100, height: 100 },
    comprobante: null,
  });
  expect(Alert.alert).toHaveBeenLastCalledWith(
    'No se pudo guardar el pedido', expect.stringContaining('El servidor no confirmó')
  );
  expect(vista.getByLabelText('Vista previa: Referencia del pastel')).toBeTruthy();
  expect(vista.getByRole('button', { name: 'Guardar pedido' })).toBeEnabled();
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('bloquea otro envío, los adjuntos y el cierre mientras espera al servidor', async () => {
  let confirmar;
  const respuestaPendiente = new Promise((resolve) => { confirmar = resolve; });
  const guardar = jest.fn().mockReturnValue(respuestaPendiente);
  const cerrar = jest.fn();
  const vista = await render(<NuevoPedidoModal alCerrar={cerrar} alGuardar={guardar} />);
  const usuario = userEvent.setup();

  await usuario.press(vista.getByRole('button', { name: 'Guardar pedido' }));

  expect(guardar).toHaveBeenCalledTimes(1);
  expect(vista.getByRole('button', { name: 'Guardar pedido' })).toBeDisabled();
  expect(vista.getByLabelText('Cerrar registro de pedido')).toBeDisabled();
  expect(vista.getByLabelText('Elegir de galería: Referencia del pastel')).toBeDisabled();
  await fireEvent(vista.root, 'requestClose');
  expect(cerrar).not.toHaveBeenCalled();
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();

  await act(async () => { confirmar({ status: 201 }); });

  expect(vista.getByRole('button', { name: 'Pedido guardado' })).toBeDisabled();
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  expect(guardar).toHaveBeenCalledTimes(1);
  const botones = Alert.alert.mock.calls.at(-1)[2];
  await act(() => botones[0].onPress());
  expect(cerrar).toHaveBeenCalledTimes(1);
});

test('informa por separado el fallo de notificación después de guardar', async () => {
  Notifications.scheduleNotificationAsync.mockRejectedValue(new Error('Sin servicio'));
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  const guardar = jest.fn().mockResolvedValue({ status: 201 });
  const vista = await render(<NuevoPedidoModal alCerrar={jest.fn()} alGuardar={guardar} />);

  await fireEvent.press(vista.getByRole('button', { name: 'Guardar pedido' }));

  expect(Alert.alert).toHaveBeenLastCalledWith(
    'Pedido guardado',
    expect.stringContaining('No se pudo mostrar la notificación local'),
    expect.any(Array),
    { cancelable: false }
  );
  expect(vista.getByRole('button', { name: 'Pedido guardado' })).toBeDisabled();
  expect(guardar).toHaveBeenCalledTimes(1);
});

test('el botón de Saul sigue generando el token con el canal compartido', async () => {
  const vista = await render(<NotificacionesPush />);

  await fireEvent.press(vista.getByText('Generar Token'));

  expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledTimes(1);
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proyecto-prueba' });
  expect(vista.getByText('ExponentPushToken[prueba]')).toBeTruthy();
  expect(vista.getByText('Token generado correctamente.')).toBeTruthy();
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('en web el panel no intenta generar un token nativo', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  const vista = await render(<NotificacionesPush />);

  await fireEvent.press(vista.getByText('Generar Token'));

  expect(vista.getByText('La generación de tokens está disponible en Android y iOS.')).toBeTruthy();
  expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
  expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
});
