import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { fireEvent, renderRouter, screen, testRouter, waitFor } from 'expo-router/testing-library';
import { router } from 'expo-router';
import Layout from '../src/app/_layout';
import Registro from '../src/app/registro';
import Login from '../src/app/login';
import Cuenta from '../src/app/cuenta';
import { useSesion } from '../src/contexto/AccesoLocal';
import { eliminarToken, guardarToken, obtenerToken } from '../src/servicios/tokenSesion';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../src/servicios/tokenSesion', () => ({ obtenerToken: jest.fn(), guardarToken: jest.fn(), eliminarToken: jest.fn() }));
jest.mock('../src/servicios/notificaciones', () => ({ configurarPresentacionNotificaciones: jest.fn(), cancelarRecordatorios: jest.fn().mockResolvedValue({ cantidad: 0 }) }));

jest.mock('../src/contexto/RecordatoriosContext', () => ({ RecordatoriosProvider: ({ children }) => children }));

const perfil = { id: 1, nombre: 'Integrante de prueba', correo: 'integrante@example.test' };
let token;
function Hoy() {
  const { usuario, cerrarSesion } = useSesion();
  return <View><Text>{`Buen día, ${usuario.nombre}`}</Text>
    <Link href="/publicaciones">Guía de pedidos</Link>
    <Pressable onPress={cerrarSesion} accessibilityRole="button"><Text>Cerrar sesión</Text></Pressable>
  </View>;
}
function Publicaciones() {
  const { cerrarSesion } = useSesion();
  return <Pressable onPress={cerrarSesion} accessibilityRole="button"><Text>Cerrar desde guía</Text></Pressable>;
}
function DetallePedido() {
  return <Text>Detalle del pedido</Text>;
}
const routes = { _layout: Layout, index: Hoy, login: Login, registro: Registro, cuenta: Cuenta, notificaciones: Hoy, ajustes: Hoy, publicaciones: Publicaciones, 'pedido/[id]': DetallePedido };

beforeEach(() => {
  jest.clearAllMocks();
  token = null;
  obtenerToken.mockImplementation(async () => token);
  guardarToken.mockImplementation(async (value) => { token = value; });
  eliminarToken.mockImplementation(async () => { token = null; });
});

test('editar la cuenta guarda el token renovado y actualiza el perfil de la sesión', async () => {
  token = 'token-anterior';
  const nuevo = { ...perfil, nombre: 'Nombre actualizado' };
  const fetch = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: true, json: async () => perfil })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ usuario: nuevo, accessToken: 'token-nuevo' }) });
  await renderRouter(routes, { initialUrl: '/' });
  await screen.findByText('Buen día, Integrante de prueba');
  await testRouter.push('/cuenta');
  await fireEvent.changeText(screen.getByLabelText('Nombre'), nuevo.nombre);
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(await screen.findByText('Buen día, Nombre actualizado')).toBeTruthy();
  expect(token).toBe('token-nuevo');
  expect(fetch.mock.calls[1][1]).toMatchObject({ method: 'PATCH', body: JSON.stringify({ nombre: nuevo.nombre }) });
});
afterEach(() => jest.restoreAllMocks());

test('un enlace directo privado pide login y entra a Hoy después de validar el perfil', async () => {
  jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce({ ok: true, json: async () => ({ accessToken: 'token-prueba' }) })
    .mockResolvedValueOnce({ ok: true, json: async () => perfil });
  await renderRouter(routes, { initialUrl: '/publicaciones' });
  await screen.findByLabelText('Tu correo');
  expect(screen).toHavePathname('/login');
  await fireEvent.changeText(screen.getByLabelText('Tu correo'), perfil.correo);
  await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'clave');
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  await screen.findByText('Buen día, Integrante de prueba');
  expect(screen).toHavePathname('/');
});

test('el detalle de un pedido también exige sesión', async () => {
  await renderRouter(routes, { initialUrl: '/pedido/1' });
  await screen.findByLabelText('Tu correo');
  expect(screen).toHavePathname('/login');
  expect(screen.queryByText('Detalle del pedido')).toBeNull();
});

test('con sesión se abre el detalle de un pedido', async () => {
  token = 'token-prueba';
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => perfil });
  await renderRouter(routes, { initialUrl: '/' });
  await screen.findByText('Buen día, Integrante de prueba');
  await testRouter.push('/pedido/1');
  expect(screen).toHavePathname('/pedido/1');
  expect(await screen.findByText('Detalle del pedido')).toBeTruthy();
});

test('logout desde una ruta privada elimina el historial privado y Atrás no lo recupera', async () => {
  token = 'token-prueba';
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => perfil });
  await renderRouter(routes, { initialUrl: '/' });
  await screen.findByText('Buen día, Integrante de prueba');
  await testRouter.push('/publicaciones');
  expect(screen).toHavePathname('/publicaciones');
  await fireEvent.press(screen.getByRole('button', { name: 'Cerrar desde guía' }));
  await screen.findByLabelText('Tu correo');
  await waitFor(() => expect(screen).toHavePathname('/login'));
  expect(token).toBeNull();
  expect(testRouter.canGoBack()).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  router.push('/publicaciones');
  await waitFor(() => expect(screen).toHavePathname('/login'));
  expect(screen).toHavePathname('/login');
  expect(screen.queryByText('Cerrar desde guía')).toBeNull();
});
test('el alta por invitación vuelve al login sin conceder una sesión', async () => {
  const llamada = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: true, status: 201, json: async () => perfil });
  await renderRouter(routes, { initialUrl: '/login' });
  await fireEvent.press(await screen.findByText('Crear cuenta con invitación'));
  await screen.findByLabelText('Nombre');
  for (const [campo, valor] of [['Nombre','Ana'],['Correo','ANA@example.test'],['Nueva contraseña','clave-ejemplo-123'],['Código de invitación','invitacion-123']]) {
    await fireEvent.changeText(screen.getByLabelText(campo), valor);
  }
  await fireEvent.press(screen.getByText('Registrarme'));
  await screen.findByText(/Cuenta creada/);
  expect(llamada.mock.calls[0][0]).toMatch(/auth\/registro$/);
  await fireEvent.press(screen.getByText('Volver al inicio de sesión'));
  await screen.findByLabelText('Tu correo');
  expect(testRouter.canGoBack()).toBe(false);
});
