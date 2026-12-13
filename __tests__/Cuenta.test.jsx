import { beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Cuenta from '../src/app/cuenta';
import { useSesion } from '../src/contexto/AccesoLocal';

jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: jest.fn() }));
jest.mock('../src/contexto/AccesoLocal', () => ({ useSesion: jest.fn() }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-native-vector-icons/ionicons', () => ({ Ionicons: () => null }));

let actualizar;
beforeEach(() => {
  jest.clearAllMocks();
  actualizar = jest.fn().mockResolvedValue({});
  useLocalSearchParams.mockReturnValue({});
  useSesion.mockReturnValue({ usuario: { nombre: 'Enny', correo: 'enny@example.test' }, actualizarCuenta: actualizar, validarSesion: jest.fn() });
});

test('guarda el nombre sin pedir contraseña y vuelve al perfil', async () => {
  await render(<Cuenta />);
  await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Enny Juliano');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(actualizar).toHaveBeenCalledWith({ nombre: 'Enny Juliano' });
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
});

test('cambiar correo requiere la contraseña actual y conserva los errores de la API', async () => {
  await render(<Cuenta />);
  await fireEvent.changeText(screen.getByLabelText('Correo electrónico'), 'nuevo@example.test');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(actualizar).not.toHaveBeenCalled();
  expect(screen.getByText('Ingresa tu contraseña actual.')).toBeTruthy();
  actualizar.mockRejectedValueOnce(Object.assign(new Error('Comprueba tu contraseña actual.'), { errores: { passwordActual: 'La contraseña actual no es correcta.' } }));
  await fireEvent.changeText(screen.getByLabelText('Contraseña actual'), 'incorrecta');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(actualizar).toHaveBeenCalledWith({ nombre: 'Enny', correo: 'nuevo@example.test', passwordActual: 'incorrecta' });
  expect(await screen.findByText('La contraseña actual no es correcta.')).toBeTruthy();
  expect(router.back).not.toHaveBeenCalled();
});

test('valida longitud y confirmación antes de guardar una contraseña', async () => {
  useLocalSearchParams.mockReturnValue({ modo: 'clave' });
  await render(<Cuenta />);
  await fireEvent.changeText(screen.getByLabelText('Contraseña actual'), 'clave anterior');
  await fireEvent.changeText(screen.getByLabelText('Nueva contraseña'), 'corta');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(screen.getByText('Usa entre 12 y 256 caracteres.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Nueva contraseña'), 'mi nueva clave segura');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(screen.getByText('Las contraseñas no coinciden.')).toBeTruthy();
  expect(actualizar).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText('Repetir contraseña'), 'mi nueva clave segura');
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(actualizar).toHaveBeenCalledWith({ passwordActual: 'clave anterior', nuevaPassword: 'mi nueva clave segura' });
  await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
});
