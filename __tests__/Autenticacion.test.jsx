import { beforeEach, afterEach, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import { AccesoLocal, useSesion } from '../src/contexto/AccesoLocal';
import LoginScreens from '../src/screens/LoginScreens';
import { autenticar, consultarPerfil, ErrorAutenticacion } from '../src/servicios/autenticacion';
import { cancelarRecordatorios } from '../src/servicios/notificaciones';
import { eliminarToken, guardarToken, obtenerToken } from '../src/servicios/tokenSesion';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../src/servicios/tokenSesion', () => ({ obtenerToken: jest.fn(), guardarToken: jest.fn(), eliminarToken: jest.fn() }));
jest.mock('../src/servicios/notificaciones', () => ({ configurarPresentacionNotificaciones: jest.fn(), cancelarRecordatorios: jest.fn().mockResolvedValue({ cantidad: 0 }) }));

const perfil = { id: 1, nombre: 'Integrante de prueba', correo: 'integrante@example.test' };
const ok = (body) => ({ ok: true, status: 200, json: async () => body });
let token;

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  token = null;
  obtenerToken.mockImplementation(async () => token);
  guardarToken.mockImplementation(async (value) => { token = value; });
  eliminarToken.mockImplementation(async () => { token = null; });
});
afterEach(() => jest.restoreAllMocks());

const sesion = () => renderHook(() => useSesion(), { wrapper: AccesoLocal });

test('login hace POST, consulta el perfil con Bearer y solo entonces autoriza', async () => {
  let completarPerfil;
  const fetchMock = jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(ok({ accessToken: 'token-prueba' }))
    .mockImplementationOnce(() => new Promise((resolve) => { completarPerfil = resolve; }));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
  let ingreso;
  await act(async () => { ingreso = result.current.iniciarSesion(' INTEGRANTE@EXAMPLE.TEST ', 'clave'); });
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(result.current.usuario).toBeNull();
  expect(result.current.estado).toBe('cargando');
  expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({
    method: 'POST', body: JSON.stringify({ correo: perfil.correo, password: 'clave' }),
  }));
  expect(fetchMock.mock.calls[1][1].headers).toEqual({ Authorization: 'Bearer token-prueba' });
  await act(async () => { completarPerfil(ok(perfil)); await ingreso; });
  expect(result.current.estado).toBe('autenticado');
  expect(result.current.usuario).toEqual(perfil);
});

test('restaura una sesión guardada consultando /auth/me', async () => {
  token = 'token-prueba';
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok(perfil));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.usuario).toEqual(perfil));
  expect(result.current.estado).toBe('autenticado');
});

test('un 401 borra el token y explica que la sesión terminó', async () => {
  token = 'token-prueba';
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 401 });
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
  expect(token).toBeNull();
  expect(result.current.usuario).toBeNull();
  expect(result.current.mensaje).toMatch(/sesión terminó/);
});

test.each(['red', 'servidor'])('conserva el token tras falla de %s y permite reintentar', async (tipo) => {
  token = 'token-prueba';
  const consulta = jest.spyOn(globalThis, 'fetch');
  if (tipo === 'red') consulta.mockRejectedValueOnce(new TypeError('offline'));
  else consulta.mockResolvedValueOnce({ ok: false, status: 503 });
  consulta.mockResolvedValueOnce(ok(perfil));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('error'));
  expect(token).toBe('token-prueba');
  expect(eliminarToken).not.toHaveBeenCalled();
  await act(() => result.current.validarSesion());
  expect(result.current.usuario).toEqual(perfil);
});

test('retira la sesión antigua de correo y conserva las solicitudes', async () => {
  await AsyncStorage.setItem('@dulce_juliano/sesion', JSON.stringify({ correo: perfil.correo }));
  await AsyncStorage.setItem('@dulce_juliano/solicitudes', '[{"id":"SOL-1"}]');
  const consulta = jest.spyOn(globalThis, 'fetch');
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
  expect(result.current.mensaje).toMatch(/vuelve a ingresar/);
  expect(await AsyncStorage.getItem('@dulce_juliano/sesion')).toBeNull();
  expect(await AsyncStorage.getItem('@dulce_juliano/solicitudes')).toBe('[{"id":"SOL-1"}]');
  expect(consulta).not.toHaveBeenCalled();
});

test('logout descarta una respuesta de perfil que llega tarde', async () => {
  token = 'token-prueba';
  let completar;
  jest.spyOn(globalThis, 'fetch').mockImplementationOnce(() => new Promise((resolve) => { completar = resolve; }));
  const { result } = await sesion();
  await waitFor(() => expect(completar).toBeDefined());
  await act(() => result.current.cerrarSesion());
  await act(async () => { completar(ok(perfil)); });
  expect(token).toBeNull();
  expect(result.current.estado).toBe('sin-sesion');
  expect(result.current.usuario).toBeNull();
});

test('cerrar sesión borra la información guardada para usar sin conexión', async () => {
  token = 'token-prueba';
  await AsyncStorage.setItem('@dulce_juliano/cache/clientes:{}', '{"datos":[],"guardadoEn":"2026-12-07T19:00:00.000Z"}');
  await AsyncStorage.setItem('@dulce_juliano/solicitudes', '[{"id":"SOL-1"}]');
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok(perfil));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('autenticado'));
  await act(() => result.current.cerrarSesion());
  expect(await AsyncStorage.getItem('@dulce_juliano/cache/clientes:{}')).toBeNull();
  expect(await AsyncStorage.getItem('@dulce_juliano/solicitudes')).toBe('[{"id":"SOL-1"}]');
});

test('una sesión vencida (401) también borra la información guardada', async () => {
  token = 'token-prueba';
  await AsyncStorage.setItem('@dulce_juliano/cache/pedidos:{}', '{"datos":[],"guardadoEn":"2026-12-07T19:00:00.000Z"}');
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 401 });
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
  expect(await AsyncStorage.getItem('@dulce_juliano/cache/pedidos:{}')).toBeNull();
});

test('sin red conserva la información guardada', async () => {
  token = 'token-prueba';
  await AsyncStorage.setItem('@dulce_juliano/cache/pedidos:{}', '{"datos":[],"guardadoEn":"2026-12-07T19:00:00.000Z"}');
  jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('offline'));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('error'));
  expect(await AsyncStorage.getItem('@dulce_juliano/cache/pedidos:{}')).not.toBeNull();
});

test('mantiene la contraseña enmascarada e impide envíos repetidos', async () => {
  let completar;
  const onLogin = jest.fn(() => new Promise((resolve) => { completar = resolve; }));
  const vista = await render(<LoginScreens onLogin={onLogin} />);
  const clave = vista.getByLabelText('Contraseña');
  expect(clave.props.secureTextEntry).toBe(true);
  await fireEvent.changeText(vista.getByLabelText('Tu correo'), perfil.correo);
  await fireEvent.changeText(clave, 'clave');
  await fireEvent.press(vista.getByRole('button', { name: 'Entrar' }));
  await fireEvent.press(vista.getByRole('button', { name: 'Ingresando…' }));
  expect(onLogin).toHaveBeenCalledTimes(1);
  await act(async () => { completar(); });
});

test('credenciales incorrectas no crean sesión y el mensaje recibido del servidor no se muestra', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 401,
    json: async () => ({ message: 'dato privado del servidor' }) });
  await expect(autenticar(perfil.correo, 'incorrecta')).rejects.toEqual(
    expect.objectContaining({ status: 401, message: 'Correo o contraseña incorrectos.' }));
  expect(guardarToken).not.toHaveBeenCalled();
});

test('rechaza un perfil incompleto sin convertirlo en una sesión autorizada', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok({ correo: perfil.correo }));
  await expect(consultarPerfil('token-prueba')).rejects.toBeInstanceOf(ErrorAutenticacion);
});

test('si el perfil falla justo después del login conserva el token para Reintentar', async () => {
  jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(ok({ accessToken: 'token-prueba' }))
    .mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce(ok(perfil));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
  await act(() => result.current.iniciarSesion(perfil.correo, 'clave'));
  expect(result.current.estado).toBe('error');
  expect(token).toBe('token-prueba');
  expect(result.current.usuario).toBeNull();
  await act(() => result.current.validarSesion());
  expect(result.current.usuario).toEqual(perfil);
});

test('al volver al primer plano un 401 del servidor termina una sesión ya abierta', async () => {
  token = 'token-prueba';
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok(perfil)).mockResolvedValueOnce({ ok: false, status: 401 });
  const evento = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('autenticado'));
  await act(async () => { evento.mock.calls[0][1]('active'); });
  await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
  expect(result.current.usuario).toBeNull();
  expect(token).toBeNull();
});

test.each(['red', 'servidor'])('una revalidación en segundo plano con falla de %s conserva la sesión abierta', async (tipo) => {
  token = 'token-prueba';
  const consulta = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok(perfil));
  if (tipo === 'red') consulta.mockRejectedValueOnce(new TypeError('offline'));
  else consulta.mockResolvedValueOnce({ ok: false, status: 503 });
  const evento = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('autenticado'));
  await act(async () => { evento.mock.calls[0][1]('active'); });
  await waitFor(() => expect(consulta).toHaveBeenCalledTimes(2));
  expect(result.current.estado).toBe('autenticado');
  expect(result.current.usuario).toEqual(perfil);
  expect(token).toBe('token-prueba');
});

test('la revalidación silenciosa que pide la API de negocio también conserva la sesión sin red', async () => {
  token = 'token-prueba';
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok(perfil)).mockRejectedValueOnce(new TypeError('offline'));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('autenticado'));
  await act(() => result.current.validarSesion(true));
  expect(result.current.estado).toBe('autenticado');
  expect(result.current.usuario).toEqual(perfil);
});

test('si SecureStore no puede borrar el token bloquea el acceso hasta completar el cierre', async () => {
  token = 'token-prueba';
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(ok(perfil));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('autenticado'));
  eliminarToken.mockRejectedValueOnce(new Error('almacenamiento no disponible'));
  await act(() => result.current.cerrarSesion());
  expect(result.current.estado).toBe('error-cierre');
  expect(result.current.usuario).toBeNull();
  await act(() => result.current.cerrarSesion());
  expect(result.current.estado).toBe('sin-sesion');
  expect(token).toBeNull();
});
test('un fallo de avisos permite entrar y salir y limpia las consultas', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  cancelarRecordatorios.mockRejectedValueOnce(new Error('aviso'));
  const { result } = await sesion();
  await waitFor(() => expect(result.current.estado).toBe('sin-sesion'));
  await AsyncStorage.setItem('@dulce_juliano/cache/privada', 'dato');
  cancelarRecordatorios.mockRejectedValueOnce(new Error('aviso'));
  await act(() => result.current.cerrarSesion());
  expect(await AsyncStorage.getItem('@dulce_juliano/cache/privada')).toBeNull();
  expect(result.current.estado).toBe('sin-sesion');
});
