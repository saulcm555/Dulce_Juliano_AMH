import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { eliminarToken, guardarToken, obtenerToken } from '../src/servicios/tokenSesion';

jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn(), deleteItemAsync: jest.fn() }));
const plataforma = Platform.OS;
beforeEach(() => jest.clearAllMocks());
afterEach(() => { Platform.OS = plataforma; });

test('Android/iOS guardan, leen y borran con SecureStore', async () => {
  for (const os of ['android', 'ios']) {
    Platform.OS = os;
    SecureStore.getItemAsync.mockResolvedValue('token-prueba');
    await guardarToken('token-prueba');
    expect(await obtenerToken()).toBe('token-prueba');
    await eliminarToken();
  }
  expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(2);
  expect(SecureStore.getItemAsync).toHaveBeenCalledTimes(2);
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledTimes(2);
});

test('web usa únicamente memoria y borra el token al salir', async () => {
  Platform.OS = 'web';
  await guardarToken('token-prueba');
  expect(await obtenerToken()).toBe('token-prueba');
  await eliminarToken();
  expect(await obtenerToken()).toBeNull();
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
});
