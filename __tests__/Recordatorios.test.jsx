import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { useRecordatorios, cargarEntregas } from '../src/contexto/RecordatoriosContext';
import { listarPedidos } from '../src/servicios/pedidos';
import NotificacionesPush from '../src/screens/NotificacionesPush';
import { useBandejaNotificaciones } from '../src/hooks/useBandejaNotificaciones';
import { BANDEJA_VACIA, generarAvisos, fusionarAvisos, borrarAvisos, restaurarAvisos, filtrarAvisos } from '../src/utils/bandejaNotificaciones';

jest.mock('../src/contexto/RecordatoriosContext', () => ({ ...jest.requireActual('../src/contexto/RecordatoriosContext'), useRecordatorios: jest.fn() }));
jest.mock('../src/servicios/pedidos', () => ({ listarPedidos: jest.fn(), ESTADOS_ACTIVOS: ['pendiente', 'en_proceso', 'listo'] }));
jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-notifications', () => ({ AndroidImportance: { MAX: 5 } }));
jest.mock('@react-native-vector-icons/ionicons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@expo/ui', () => {
  const { View, Text, Pressable } = require('react-native');
  return {
    Host: ({ children }) => children, BottomSheet: ({ children }) => children,
    Column: View, Text,
    Button: ({ label, onPress, disabled }) => <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}><Text>{label}</Text></Pressable>,
  };
});
jest.mock('react-native-gesture-handler', () => ({ GestureHandlerRootView: ({ children }) => children }));
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: ({ children, onSwipeableOpen }) => <View testID="fila-deslizable" onSwipeableOpen={onSwipeableOpen}>{children}</View> };
});
const ahora = Date.parse('2027-01-10T12:00:00-05:00');
const crear = (id, horas) => ({ id, codigo: `DJ-${id}`, estado: 'pendiente', fechaEntrega: new Date(ahora + horas * 3600000).toISOString(), cliente: { nombreCompleto: 'Ana' } });
let datos;
beforeEach(() => {
  jest.clearAllMocks();
  datos = { consulta: { datos: [crear(1, -1)], estado: 'listo', actualizando: false, error: null }, ahora, habilitados: true, cambiarHabilitados: jest.fn(), dispositivo: { cantidad: 4, permiso: { granted: true } }, error: '', refrescar: jest.fn(),
    bandeja: { avisos: generarAvisos([crear(1, -1)], ahora), marcarLeidas: jest.fn(), borrar: jest.fn(), restaurar: jest.fn(), cargando: false, error: '' } };
  useRecordatorios.mockReturnValue(datos);
});
test('muestra avisos compactos sin bloques de permisos ni pedidos futuros', async () => {
  await render(<NotificacionesPush alAbrirPedido={jest.fn()} />);
  expect(screen.getByText('Entrega en una hora')).toBeTruthy();
  expect(screen.getByText('Hora de entrega')).toBeTruthy();
  expect(screen.queryByText('Permitir notificaciones')).toBeNull();
  expect(screen.queryByText('Recordatorios de entrega')).toBeNull();
});
test('abre el pedido y marca el aviso como leído', async () => {
  const abrir = jest.fn();
  await render(<NotificacionesPush alAbrirPedido={abrir} />);
  await fireEvent.press(screen.getByText('Entrega en una hora'));
  expect(abrir).toHaveBeenCalledWith({ id: 1 });
  expect(datos.bandeja.marcarLeidas).toHaveBeenCalledWith([datos.bandeja.avisos[0].id]);
});
test('borrar uno y deshacer no altera el pedido', async () => {
  const abrir = jest.fn();
  await render(<NotificacionesPush alAbrirPedido={abrir} />);
  await fireEvent.press(screen.getByLabelText('Borrar aviso DJ-1, una hora antes'));
  expect(datos.bandeja.borrar).toHaveBeenCalledWith([datos.bandeja.avisos[0].id]);
  await fireEvent.press(screen.getByText('Deshacer'));
  expect(datos.bandeja.restaurar).toHaveBeenCalledWith([datos.bandeja.avisos[0]]);
  expect(abrir).not.toHaveBeenCalled();
});
test('deslizar borra el aviso con opción de deshacer', async () => {
  await render(<NotificacionesPush alAbrirPedido={jest.fn()} />);
  await fireEvent(screen.getAllByTestId('fila-deslizable')[0], 'swipeableOpen', 'left');
  expect(datos.bandeja.borrar).toHaveBeenCalledWith([datos.bandeja.avisos[0].id]);
  expect(screen.getByText('Deshacer')).toBeTruthy();
});
test('borrar todo abarca avisos de todas las páginas incluso con filtro activo', async () => {
  datos.bandeja.avisos = Array.from({ length: 32 }, (_, id) => ({ ...generarAvisos([crear(id, -1)], ahora)[0], leida: id === 0 }));
  await render(<NotificacionesPush alAbrirPedido={jest.fn()} />);
  await fireEvent.press(screen.getByRole('tab', { name: 'Sin leer' }));
  await fireEvent.press(screen.getByLabelText('Opciones de notificaciones'));
  await fireEvent.press(screen.getByText('Vaciar todas las notificaciones'));
  expect(datos.bandeja.borrar).toHaveBeenCalledWith(datos.bandeja.avisos.map((a) => a.id));
  await fireEvent.press(screen.getByText('Deshacer'));
  expect(datos.bandeja.restaurar).toHaveBeenCalledWith(datos.bandeja.avisos);
});
test('pagina 15 avisos y la búsqueda vuelve a la primera página', async () => {
  datos.bandeja.avisos = Array.from({ length: 32 }, (_, id) => generarAvisos([crear(id, -1)], ahora)[0]);
  await render(<NotificacionesPush alAbrirPedido={jest.fn()} />);
  expect(screen.getByText('1 de 3 · 32 avisos')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Página siguiente'));
  expect(screen.getByText('2 de 3 · 32 avisos')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Buscar notificaciones'), 'DJ-31');
  expect(screen.queryByText('2 de 3 · 32 avisos')).toBeNull();
  expect(screen.getAllByText('Entrega en una hora')).toHaveLength(1);
});
test('filtra sin leer y permite marcar todos desde opciones', async () => {
  datos.bandeja.avisos[0].leida = true;
  await render(<NotificacionesPush alAbrirPedido={jest.fn()} />);
  await fireEvent.press(screen.getByRole('tab', { name: 'Sin leer' }));
  expect(screen.queryByText('Entrega en una hora')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Opciones de notificaciones'));
  await fireEvent.press(screen.getByText('Marcar todas como leídas'));
  expect(datos.bandeja.marcarLeidas).toHaveBeenCalledWith(datos.bandeja.avisos.map((a) => a.id));
});
test('una notificación borrada no reaparece al sincronizar, pero una nueva fecha sí', () => {
  const avisos = generarAvisos([crear(1, -1)], ahora);
  const estado = borrarAvisos(fusionarAvisos(BANDEJA_VACIA, avisos), [avisos[0].id]);
  expect(fusionarAvisos(estado, avisos).avisos).toHaveLength(1);
  const reprogramados = generarAvisos([crear(1, -2)], ahora);
  expect(fusionarAvisos(estado, reprogramados).avisos).toHaveLength(3);
  expect(restaurarAvisos(estado, [avisos[0]]).avisos).toHaveLength(2);
});
test('no inventa avisos futuros ni anteriores al registro del pedido', () => {
  expect(generarAvisos([crear(1, 4)], ahora)).toEqual([]);
  expect(generarAvisos([{ ...crear(1, 0.5), creadoEn: new Date(ahora).toISOString() }], ahora)).toEqual([]);
});
test('Hoy usa la fecha del aviso; Sin leer respeta la lectura', () => {
  const avisos = generarAvisos([crear(1, -30), crear(2, -1)], ahora);
  expect(filtrarAvisos(avisos, 'Hoy', '', ahora)).toHaveLength(2);
  expect(filtrarAvisos(avisos.map((a) => ({ ...a, leida: true })), 'Sin leer', '', ahora)).toHaveLength(0);
});
test('conserva lectura y borrado después de reiniciar el historial', async () => {
  const pedidos = [crear(1, -1)];
  const { result, unmount } = await renderHook(() => useBandejaNotificaciones(1, pedidos, ahora, 0));
  await waitFor(() => expect(result.current.avisos).toHaveLength(2));
  const [primero, segundo] = result.current.avisos;
  await act(() => result.current.marcarLeidas([primero.id]));
  await act(() => result.current.borrar([segundo.id]));
  await waitFor(async () => expect(JSON.parse(await AsyncStorage.getItem('@dulce_juliano/bandeja/1')).avisos).toHaveLength(1));
  await unmount();
  const nueva = await renderHook(() => useBandejaNotificaciones(1, pedidos, ahora, 0));
  await waitFor(() => expect(nueva.result.current.avisos).toHaveLength(1));
  expect(nueva.result.current.avisos[0].leida).toBe(true);
});
test('carga todas las páginas de pedidos para reconciliar avisos', async () => {
  listarPedidos.mockResolvedValueOnce({ datos: Array.from({ length: 100 }, (_, i) => crear(i + 1, 2)), paginacion: { total: 101 } });
  listarPedidos.mockResolvedValueOnce({ datos: [crear(101, 5)], paginacion: { total: 101 } });
  expect(await cargarEntregas()).toHaveLength(101);
});

test('el menú solo ofrece acciones de notificaciones y permite vaciar todas', async () => {
  await render(<NotificacionesPush alAbrirPedido={jest.fn()} />);
  await fireEvent.press(screen.getByLabelText('Opciones de notificaciones'));
  expect(screen.queryByText('Cerrar sesión')).toBeNull();
  expect(screen.queryByText('Ajustes')).toBeNull();
  await fireEvent.press(screen.getByText('Vaciar todas las notificaciones'));
  expect(datos.bandeja.borrar).toHaveBeenCalledWith(datos.bandeja.avisos.map((aviso) => aviso.id));
  expect(screen.getByText('Deshacer')).toBeTruthy();
});
