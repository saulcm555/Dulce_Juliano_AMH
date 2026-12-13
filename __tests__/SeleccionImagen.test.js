import { beforeEach, expect, jest, test } from '@jest/globals';
import * as ImagePicker from 'expo-image-picker';
import { elegirImagen, ErrorSeleccionImagen } from '../src/servicios/seleccionImagen';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

const foto = { uri: 'file:///pastel.jpg', width: 100, height: 100 };

beforeEach(() => {
  jest.clearAllMocks();
  ImagePicker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });
});

test('la galería devuelve la foto elegida sin pedir permiso de cámara', async () => {
  ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({ canceled: false, assets: [foto] });
  await expect(elegirImagen('galeria')).resolves.toBe(foto);
  expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
});

test('la cámara pide permiso y devuelve la foto tomada', async () => {
  ImagePicker.launchCameraAsync.mockResolvedValueOnce({ canceled: false, assets: [foto] });
  await expect(elegirImagen('camara')).resolves.toBe(foto);
  expect(ImagePicker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
});

test('cancelar devuelve null', async () => {
  ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({ canceled: true, assets: null });
  await expect(elegirImagen('galeria')).resolves.toBeNull();
});

test('sin permiso de cámara explica qué hacer', async () => {
  ImagePicker.requestCameraPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false });
  const error = await elegirImagen('camara').catch((e) => e);
  expect(error).toBeInstanceOf(ErrorSeleccionImagen);
  expect(error.message).toMatch(/bloqueado.*ajustes/);
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
});

test('si el selector falla lo informa', async () => {
  ImagePicker.launchImageLibraryAsync.mockRejectedValueOnce(new Error('nativo'));
  await expect(elegirImagen('galeria')).rejects.toThrow('No se pudo abrir la galería');
});
