import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from 'react-native';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { API_URL, usarServidor } from '../src/config/api';
import { conectarServidor, normalizarServidor, restaurarServidor } from '../src/servicios/servidor';
import { guardarToken, obtenerToken } from '../src/servicios/tokenSesion';
import { useSesion } from '../src/contexto/AccesoLocal';
import { listarClientes } from '../src/servicios/clientes';
import { fuenteImagen } from '../src/servicios/pedidos';
import Login from '../src/app/login';
import Registro from '../src/app/registro';
import Layout from '../src/app/_layout';

let mockValor;
jest.mock('expo-secure-store', () => ({
  getItemAsync: async () => mockValor,
  setItemAsync: async (_, valor) => { mockValor = valor; },
  deleteItemAsync: async () => { mockValor = null; },
}));
jest.mock('../src/config/api', () => {
  const valor = process.env.EXPO_PUBLIC_SERVIDOR_CONFIGURABLE;
  process.env.EXPO_PUBLIC_SERVIDOR_CONFIGURABLE = '1';
  const config = jest.requireActual('../src/config/api');
  if (valor === undefined) delete process.env.EXPO_PUBLIC_SERVIDOR_CONFIGURABLE;
  else process.env.EXPO_PUBLIC_SERVIDOR_CONFIGURABLE = valor;
  return config;
});
jest.mock('../src/servicios/notificaciones', () => ({
  configurarPresentacionNotificaciones: jest.fn(), cancelarRecordatorios: jest.fn(),
}));
jest.mock('../src/contexto/RecordatoriosContext', () => ({ RecordatoriosProvider: ({ children }) => children }));

const url = 'http://192.168.1.23:3000';
const otro = 'https://api.example.org';
const ok = (body) => ({ ok: true, json: async () => body });
const salud = ok({ status: 'ok' });
const contrato = ok({ paths: { '/pedidos': { get: {} }, '/clientes': { get: {} },
  '/auth/login': { post: {} }, '/auth/registro': { post: {} } } });

function Inicio() {
  const { usuario, cerrarSesion } = useSesion();
  return <Text onPress={cerrarSesion}>Salir de {usuario.nombre}</Text>;
}
const routes = { _layout: Layout, login: Login, registro: Registro, index: Inicio,
  cuenta: Inicio, ajustes: Inicio, notificaciones: Inicio, publicaciones: Inicio, 'pedido/[id]': Inicio };

beforeEach(() => {
  usarServidor('');
  mockValor = null;
});
afterEach(() => jest.restoreAllMocks());

test.each([
  [' 192.168.1.23 ', url], [url + '/health', url], ['10.0.2.2:3100', 'http://10.0.2.2:3100'],
  ['172.16.23.9', 'http://172.16.23.9:3000'], ['pc.local', 'http://pc.local:3000'],
  [otro + '/docs/', otro], [otro + '/', otro],
])('normaliza %s', (valor, destino) => expect(normalizarServidor(valor)).toBe(destino));

test.each(['', '0.0.0.0', 'localhost', '127.0.0.1:3000', '192.168.0.999', '10.1.1.1:0',
  '10.0.0.1:65536', 'http://example.org', 'http://172.32.0.1', 'ftp://example.org',
  'https://a:b@example.org', otro + '?clave=1', otro + '/auth/login', '10.0.3.4#test'])(
  'rechaza %s sin enviar una solicitud', (valor) => expect(() => normalizarServidor(valor)).toThrow());

test('si una prueba falla conserva el destino anterior, incluso al reiniciar', async () => {
  const peticion = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(salud).mockResolvedValueOnce(contrato)
    .mockResolvedValueOnce(salud).mockResolvedValueOnce(ok({})).mockRejectedValueOnce(new Error('sin red'));
  await conectarServidor(url);
  await expect(conectarServidor(otro)).rejects.toThrow(/API actual/);
  await expect(conectarServidor(otro)).rejects.toThrow(/conectar/);
  expect(API_URL).toBe(url);
  usarServidor('');
  expect(await restaurarServidor()).toBe(url);
  expect(peticion.mock.calls).toHaveLength(5);
});

test('una sesión guardada solo sirve para su propio servidor', async () => {
  usarServidor(url);
  await guardarToken('privado');
  expect(await obtenerToken()).toBe('privado');
  usarServidor(otro);
  expect(await obtenerToken()).toBeNull();
});

test('instalación sobre APK antiguo, conexión, acceso, salida y cambio de PC sin compartir datos', async () => {
  mockValor = 'token-antiguo-sin-origen';
  await AsyncStorage.setItem('@dulce_juliano/cache/1', 'datos de otra máquina');
  const peticion = jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(salud).mockResolvedValueOnce(contrato)
    .mockResolvedValueOnce(ok({ accessToken: 'nuevo' }))
    .mockResolvedValueOnce(ok({ id: 1, correo: 'ana@example.test', nombre: 'Ana', rol: 'admin' }))
    .mockResolvedValueOnce(ok({ datos: [] }))
    .mockResolvedValueOnce(salud).mockResolvedValueOnce(contrato);
  await renderRouter(routes, { initialUrl: '/registro' });
  await screen.findByText('Configurar servidor');
  expect(mockValor).toBeNull();
  expect(await AsyncStorage.getItem('@dulce_juliano/cache/1')).toBeNull();
  expect(peticion).not.toHaveBeenCalled();
  const configurar = async (servidor) => {
    await fireEvent.changeText(screen.getByLabelText('IP o dirección del servidor'), servidor);
    await fireEvent.press(screen.getByText('Probar y guardar'));
    await screen.findByLabelText('Tu correo');
  };
  await configurar('192.168.1.23');
  expect(screen.getByText(url)).toBeTruthy();
  expect(peticion.mock.calls[0][0]).toBe(url + '/health');
  expect(peticion.mock.calls[1][0]).toBe(url + '/openapi.json');
  await fireEvent.changeText(screen.getByLabelText('Tu correo'), 'ana@example.test');
  await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'prueba');
  await fireEvent.press(screen.getByText('Entrar'));
  await screen.findByText('Salir de Ana');
  await listarClientes();
  expect(peticion.mock.calls[2][0]).toBe(url + '/auth/login');
  expect(peticion.mock.calls[3][0]).toBe(url + '/auth/me');
  expect(peticion.mock.calls[4][0]).toBe(url + '/clientes');
  expect(peticion.mock.calls[4][1].headers.Authorization).toBe('Bearer nuevo');
  await fireEvent.press(screen.getByText('Salir de Ana'));
  await fireEvent.press(await screen.findByText('Cambiar servidor'));
  await configurar(otro);
  await waitFor(() => expect(API_URL).toBe(otro));
  expect(mockValor).toBeNull();
  expect(screen.getByLabelText('Contraseña').props.value).toBe('');
  expect(peticion.mock.calls[5][0]).toBe(otro + '/health');
  expect(peticion.mock.calls[5][1].headers).toBeUndefined();
  expect(fuenteImagen({ imagenes: { referencia: '/foto' } }, 'referencia', 'nuevo').uri).toBe(otro + '/foto');
});
